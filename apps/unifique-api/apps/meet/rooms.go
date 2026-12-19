package meet

import (
	"crypto/rand"
	"encoding/json"
	"io"
	"net/http"
	"regexp"
	"strings"
	"unicode/utf8"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

// roomAlphabet não contém caracteres ambíguos (0/o, 1/l/i) para leitura humana.
const roomAlphabet = "abcdefghjkmnpqrstuvwxyz23456789"

var uuidPattern = regexp.MustCompile(`(?i)^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$`)

// generateRoomID gera um ID de sala único de 12 caracteres (não-adivinhável).
func generateRoomID() string {
	b := make([]byte, 12)
	if _, err := rand.Read(b); err != nil {
		// Fallback extrememente improvável.
		return "sala00000000"
	}
	out := make([]byte, 12)
	for i := 0; i < 12; i++ {
		out[i] = roomAlphabet[int(b[i])%len(roomAlphabet)]
	}
	return string(out)
}

// normalizeEmails normaliza (minúsculas, trim), remove vazios e duplicados.
func normalizeEmails(in []string) []string {
	out := make([]string, 0, len(in))
	seen := make(map[string]bool, len(in))
	for _, e := range in {
		e = strings.ToLower(strings.TrimSpace(e))
		if e == "" || seen[e] || !strings.Contains(e, "@") {
			continue
		}
		seen[e] = true
		out = append(out, e)
	}
	return out
}

// roomResponse serializa a sala para o cliente, indicando se quem pergunta é
// o dono (anfitrião) e se tem acesso (dono ou convidado).
func roomResponse(room appstore.Room, email string) map[string]any {
	return map[string]any{
		"id":         room.ID,
		"ownerEmail": room.OwnerEmail,
		"isOwner":    room.IsOwner(email),
		"canAccess":  room.CanAccess(email),
		"invited":    room.Invited,
		"name":       room.Name,
		"permanent":  room.Permanent,
		"createdAt":  room.CreatedAt,
	}
}

// requireRoomAccess conceals permanent rooms from accounts other than their owner.
func requireRoomAccess(w http.ResponseWriter, room appstore.Room, email string) bool {
	if room.CanAccess(email) {
		return true
	}
	if room.Permanent {
		web.Err(w, http.StatusNotFound, "sala não encontrada")
	} else {
		web.Err(w, http.StatusForbidden, "você não tem acesso a esta sala")
	}
	return false
}

// RoomsHandler roteia /api/meet/rooms e subcaminhos:
//   - POST   /api/meet/rooms            -> cria sala (dono = sessão)
//   - GET    /api/meet/rooms/{id}       -> info da sala + acesso?
//   - POST   /api/meet/rooms/{id}/invite -> convida e-mails (só o dono)
func RoomsHandler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	p := strings.TrimPrefix(r.URL.Path, "/api")
	p = strings.TrimPrefix(p, "/meet/rooms")
	p = strings.Trim(p, "/")
	parts := strings.Split(p, "/")

	switch {
	case p == "" && r.Method == http.MethodPost:
		createRoom(w, r, email)
	case p == "" && r.Method == http.MethodGet:
		rooms, err := appstore.ListMeetRooms(email)
		if err != nil {
			web.Err(w, http.StatusServiceUnavailable, "salas indisponíveis")
			return
		}
		visible := rooms[:0]
		for _, room := range rooms {
			if room.CanAccess(email) {
				visible = append(visible, room)
			}
		}
		web.JSON(w, http.StatusOK, map[string]any{"rooms": visible})
	case p == "permanent" && r.Method == http.MethodPost:
		createPermanentRoom(w, r, email)
	case len(parts) == 1 && parts[0] != "" && r.Method == http.MethodGet:
		roomInfo(w, email, parts[0])
	case len(parts) == 2 && parts[1] == "invite" && r.Method == http.MethodPost:
		inviteToRoom(w, r, email, parts[0])
	case len(parts) == 2 && parts[1] == "messages" && r.Method == http.MethodGet:
		roomMessages(w, email, parts[0], r)
	case len(parts) == 2 && parts[1] == "messages" && r.Method == http.MethodPost:
		createRoomMessage(w, r, email, parts[0])
	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}

func createPermanentRoom(w http.ResponseWriter, r *http.Request, email string) {
	var req struct {
		Name string `json:"name"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo inválido")
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" || utf8.RuneCountInString(name) > 80 {
		web.Err(w, http.StatusBadRequest, "informe um nome de até 80 caracteres")
		return
	}
	room, err := appstore.CreatePermanentRoom(generateRoomID(), name, email)
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao criar sala permanente")
		return
	}
	web.JSON(w, http.StatusCreated, map[string]any{"room": roomResponse(room, email)})
}

func createRoom(w http.ResponseWriter, r *http.Request, email string) {
	var req struct {
		Invited []string `json:"invited"`
	}
	_ = json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req)

	id := generateRoomID()
	room, err := appstore.CreateRoom(id, email)
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao criar a sala")
		return
	}
	if invited := normalizeEmails(req.Invited); len(invited) > 0 {
		room, err = appstore.AddRoomInvites(room.ID, email, invited)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao registrar convidados")
			return
		}
	}
	web.JSON(w, http.StatusCreated, map[string]any{"room": roomResponse(room, email)})
}

func roomInfo(w http.ResponseWriter, email, id string) {
	room, err := appstore.GetRoom(id)
	if err != nil {
		web.Err(w, http.StatusNotFound, "sala não encontrada")
		return
	}
	if !requireRoomAccess(w, room, email) {
		return
	}
	web.JSON(w, http.StatusOK, map[string]any{"room": roomResponse(room, email)})
}

func roomMessages(w http.ResponseWriter, email, id string, r *http.Request) {
	room, err := appstore.GetRoom(id)
	if err != nil {
		web.Err(w, http.StatusNotFound, "sala não encontrada")
		return
	}
	if !requireRoomAccess(w, room, email) {
		return
	}
	messages, err := appstore.ListRoomMessages(id, 300)
	if err != nil {
		web.Err(w, http.StatusServiceUnavailable, "histórico indisponível")
		return
	}
	items := make([]map[string]any, 0, len(messages))
	for _, m := range messages {
		items = append(items, map[string]any{"id": m.ID, "sender": m.SenderName, "text": m.Text, "ts": m.CreatedAt.UnixMilli(), "self": strings.EqualFold(m.SenderEmail, email), "reply": m.Reply})
	}
	web.JSON(w, http.StatusOK, map[string]any{"messages": items})
}

func createRoomMessage(w http.ResponseWriter, r *http.Request, email, id string) {
	room, err := appstore.GetRoom(id)
	if err != nil {
		web.Err(w, http.StatusNotFound, "sala não encontrada")
		return
	}
	if !requireRoomAccess(w, room, email) {
		return
	}
	var req struct {
		ID    string `json:"id"`
		Text  string `json:"text"`
		Name  string `json:"name"`
		Reply string `json:"reply"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo inválido")
		return
	}
	req.Text = strings.TrimSpace(req.Text)
	if req.Text == "" || utf8.RuneCountInString(req.Text) > 2000 {
		web.Err(w, http.StatusBadRequest, "mensagem inválida")
		return
	}
	if !uuidPattern.MatchString(req.ID) {
		web.Err(w, http.StatusBadRequest, "identificador da mensagem inválido")
		return
	}
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		req.Name = strings.Split(email, "@")[0]
	}
	if len(req.Name) > 80 {
		req.Name = req.Name[:80]
	}
	if req.Reply != "" && !uuidPattern.MatchString(req.Reply) {
		web.Err(w, http.StatusBadRequest, "referência de resposta inválida")
		return
	}
	m, err := appstore.SaveRoomMessage(id, email, req.Name, req.Text, req.Reply, req.ID)
	if err != nil {
		web.Err(w, http.StatusBadRequest, "não foi possível salvar a mensagem")
		return
	}
	web.JSON(w, http.StatusCreated, map[string]any{"message": m})
}

func inviteToRoom(w http.ResponseWriter, r *http.Request, email, id string) {
	var req struct {
		Emails []string `json:"emails"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}
	emails := normalizeEmails(req.Emails)
	if len(emails) == 0 {
		web.Err(w, http.StatusBadRequest, "informe ao menos um e-mail válido")
		return
	}
	room, err := appstore.AddRoomInvites(id, email, emails)
	if err == appstore.ErrNotFound {
		web.Err(w, http.StatusForbidden, "sala não encontrada ou você não é o dono")
		return
	}
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao convidar")
		return
	}
	web.JSON(w, http.StatusOK, map[string]any{"room": roomResponse(room, email)})
}

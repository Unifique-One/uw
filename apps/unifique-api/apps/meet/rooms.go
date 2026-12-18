package meet

import (
	"crypto/rand"
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

// roomAlphabet não contém caracteres ambíguos (0/o, 1/l/i) para leitura humana.
const roomAlphabet = "abcdefghjkmnpqrstuvwxyz23456789"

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
		"createdAt":  room.CreatedAt,
	}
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
	case len(parts) == 1 && parts[0] != "" && r.Method == http.MethodGet:
		roomInfo(w, email, parts[0])
	case len(parts) == 2 && parts[1] == "invite" && r.Method == http.MethodPost:
		inviteToRoom(w, r, email, parts[0])
	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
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
	web.JSON(w, http.StatusOK, map[string]any{"room": roomResponse(room, email)})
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
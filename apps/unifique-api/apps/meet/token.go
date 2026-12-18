package meet

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"time"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

// tokenRequest é o corpo enviado pelo frontend para obter um token de acesso.
type tokenRequest struct {
	Room     string `json:"room"`
	Identity string `json:"identity"`
}

func b64url(b []byte) string {
	return base64.RawURLEncoding.EncodeToString(b)
}

func hs256Sign(payload, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	return b64url(mac.Sum(nil))
}

func randomID(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

// signalingURL retorna o endereço WSS de sinalização do LiveKit.
func signalingURL() string {
	if u := os.Getenv("LIVEKIT_WS_URL"); u != "" {
		return u
	}
	return "wss://meet.unifique.cloud"
}

// TokenHandler emite um access token (JWT HS256) válido para o LiveKit,
// permitindo que o cliente entre na sala informada. Requer LIVEKIT_API_KEY
// e LIVEKIT_API_SECRET no ambiente (secret livekit-jwt).
//
// O acesso é controlado por e-mail: exige sessão logada e só emite o token se
// o e-mail da sessão for o dono da sala ou um e-mail convidado (sala privada).
func TokenHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		web.Err(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	// Exige sessão: o e-mail da sessão é a chave do controle de acesso.
	email, ok := web.Session(w, r)
	if !ok {
		return
	}

	apiKey := os.Getenv("LIVEKIT_API_KEY")
	apiSecret := os.Getenv("LIVEKIT_API_SECRET")
	if apiKey == "" || apiSecret == "" {
		web.Err(w, http.StatusInternalServerError, "chaves do LiveKit não configuradas")
		return
	}

	var req tokenRequest
	_ = json.NewDecoder(r.Body).Decode(&req)

	room := strings.TrimSpace(req.Room)
	if room == "" {
		web.Err(w, http.StatusBadRequest, "informe a sala")
		return
	}

	// Sala privada: deve existir e o e-mail da sessão deve ser dono ou convidado.
	roomRec, err := appstore.GetRoom(room)
	if err == appstore.ErrNotFound {
		web.Err(w, http.StatusNotFound, "sala não encontrada")
		return
	}
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao validar o acesso")
		return
	}
	if !roomRec.CanAccess(email) {
		web.Err(w, http.StatusForbidden, "você não foi convidado para esta sala")
		return
	}

	identity := strings.TrimSpace(req.Identity)
	if identity == "" {
		identity = email
	}

	now := time.Now()
	header := map[string]string{"alg": "HS256", "typ": "JWT"}
	claims := map[string]any{
		"iss": apiKey,
		"sub": identity,
		"nbf": now.Add(-5 * time.Second).Unix(),
		"exp": now.Add(6 * time.Hour).Unix(),
		"jti": randomID(12),
		"video": map[string]any{
			"roomJoin":          true,
			"room":              room,
			"roomList":          false,
			"roomRecord":        false,
			"canPublish":        true,
			"canSubscribe":      true,
			"canPublishData":    true,
			"hidden":            false,
			"recorder":          false,
			"agent":             false,
			"canUpdateMetadata": true,
		},
	}

	hb, _ := json.Marshal(header)
	cb, _ := json.Marshal(claims)
	payload := b64url(hb) + "." + b64url(cb)
	token := payload + "." + hs256Sign(payload, apiSecret)

	web.JSON(w, http.StatusOK, map[string]any{
		"token":    token,
		"room":     room,
		"identity": identity,
		"url":      signalingURL(),
	})
}

// Package integrations gates the UW AI and UW Automate pilots by Keycloak subject.
package integrations

import (
	"bytes"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"unifique-api/apps/auth"
	"unifique-api/internal/web"
)

type Grant struct {
	Tenant   string
	AI       bool
	Automate bool
}
type Gateway struct {
	grants                          map[string]Grant
	ai, model, token, automate, kid string
	key                             *rsa.PrivateKey
	client                          *http.Client
	slots                           chan struct{}
}

func origin(s string) string {
	u, err := url.Parse(s)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || (u.Path != "" && u.Path != "/") {
		return ""
	}
	return "https://" + u.Host
}
func New() *Gateway {
	g := &Gateway{ai: origin(os.Getenv("UW_LITELLM_URL")), model: os.Getenv("UW_AI_MODEL"), token: os.Getenv("UW_AI_VIRTUAL_KEY"), kid: os.Getenv("UW_AP_KEY_ID"), slots: make(chan struct{}, 4), client: &http.Client{Timeout: 45 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
	if json.Unmarshal([]byte(os.Getenv("UW_PILOT_GRANTS")), &g.grants) != nil {
		g.grants = nil
	}
	if os.Getenv("UW_AP_EMBED_LICENSED") == "true" {
		g.automate = origin(os.Getenv("UW_AP_URL"))
		if b, _ := pem.Decode([]byte(os.Getenv("UW_AP_SIGNING_KEY"))); b != nil {
			if k, err := x509.ParsePKCS8PrivateKey(b.Bytes); err == nil {
				g.key, _ = k.(*rsa.PrivateKey)
			} else {
				g.key, _ = x509.ParsePKCS1PrivateKey(b.Bytes)
			}
		}
	}
	return g
}

func (g *Gateway) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	id, name, ok := auth.Identity(r)
	if !ok {
		web.Err(w, 401, "Entre no Workspace.")
		return
	}
	grant := g.grants[id]
	allowed := id != "" && strings.TrimSpace(grant.Tenant) != ""
	ai := allowed && grant.AI && g.ai != "" && g.token != "" && g.model != ""
	ap := allowed && grant.Automate && g.automate != "" && g.kid != "" && g.key != nil && g.key.N.BitLen() >= 2048
	path := strings.TrimPrefix(r.URL.Path, "/api")
	if path == "/integrations" && r.Method == "GET" {
		web.JSON(w, 200, map[string]bool{"ai": ai, "automate": ap})
		return
	}
	if r.Method != "POST" {
		web.Err(w, 405, "Método não permitido.")
		return
	}
	if r.Header.Get("Content-Type") != "application/json" || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		web.Err(w, 403, "Solicitação recusada.")
		return
	}
	switch {
	case path == "/ai/chat" && ai:
		g.chat(w, r)
	case path == "/automate/session" && ap:
		jwt, err := g.sign(grant.Tenant, id, name)
		if err != nil {
			web.Err(w, 503, "Falha ao iniciar o UW Automate.")
			return
		}
		web.JSON(w, 200, map[string]string{"instanceUrl": g.automate, "jwtToken": jwt})
	default:
		web.Err(w, 403, "Acesso indisponível para esta conta.")
	}
}

func (g *Gateway) chat(w http.ResponseWriter, r *http.Request) {
	var in struct{ Message string }
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 32768))
	dec.DisallowUnknownFields()
	if dec.Decode(&in) != nil || dec.Decode(new(any)) != io.EOF || strings.TrimSpace(in.Message) == "" || len(in.Message) > 16000 {
		web.Err(w, 400, "Mensagem inválida.")
		return
	}
	select {
	case g.slots <- struct{}{}:
		defer func() { <-g.slots }()
	default:
		web.Err(w, 429, "Tente novamente em instantes.")
		return
	}
	body, _ := json.Marshal(map[string]any{"model": g.model, "max_tokens": 1024, "messages": []map[string]string{{"role": "user", "content": in.Message}}})
	req, err := http.NewRequestWithContext(r.Context(), "POST", g.ai+"/v1/chat/completions", bytes.NewReader(body))
	if err != nil {
		web.Err(w, 503, "Serviço indisponível.")
		return
	}
	req.Header.Set("Authorization", "Bearer "+g.token)
	req.Header.Set("Content-Type", "application/json")
	res, err := g.client.Do(req)
	if err == nil {
		defer res.Body.Close()
		var out struct {
			Choices []struct{ Message struct{ Content string } }
		}
		if res.StatusCode == 200 && json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&out) == nil && len(out.Choices) > 0 && strings.TrimSpace(out.Choices[0].Message.Content) != "" {
			web.JSON(w, 200, map[string]string{"answer": out.Choices[0].Message.Content})
			return
		}
	}
	web.Err(w, 502, "Não foi possível obter uma resposta do UW AI.")
}

func (g *Gateway) sign(tenant, id, name string) (string, error) {
	enc := base64.RawURLEncoding.EncodeToString
	part := func(m map[string]any) string { b, _ := json.Marshal(m); return enc(b) }
	user := fmt.Sprintf("%x", sha256.Sum256([]byte(tenant+"\x00"+id)))
	first, last, _ := strings.Cut(name, " ")
	header := part(map[string]any{"alg": "RS256", "typ": "JWT", "kid": g.kid})
	payload := part(map[string]any{"version": "v3", "externalUserId": user, "externalProjectId": "uw-" + user, "firstName": first, "lastName": last, "role": "EDITOR", "piecesFilterType": "NONE", "exp": time.Now().Add(2 * time.Minute).Unix()})
	digest := sha256.Sum256([]byte(header + "." + payload))
	sig, err := rsa.SignPKCS1v15(rand.Reader, g.key, crypto.SHA256, digest[:])
	return header + "." + payload + "." + enc(sig), err
}

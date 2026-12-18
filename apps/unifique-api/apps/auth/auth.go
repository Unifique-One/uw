// Package auth implementa a autenticação real do Unifique Workspace via
// Keycloak (IAM interno da Unifique). O Keycloak NUNCA é exposto ao
// cliente: o backend faz o proxy da autenticação (signup, login, sessão).
//
// Fluxos:
//   - Signup: cria o usuário no realm "unifique" via API de admin do
//     Keycloak (admin master, uso interno) e já abre a sessão.
//   - Login: valida as credenciais via password grant do client
//     "unifique-workspace" e emite a sessão (cookie httpOnly).
//   - Sessão: JWT HS256 próprio (cookie httpOnly/Secure), sem token no
//     localStorage do cliente.
//
// Configuração via ambiente (secret unifique-auth no namespace do backend):
//
//	KC_URL, KC_CLIENT_ID, KC_CLIENT_SECRET, KC_BOOTSTRAP_ADMIN_USERNAME,
//	KC_BOOTSTRAP_ADMIN_PASSWORD, SESSION_SECRET.
package auth

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

const sessionCookie = "uw_session"

// sessionTTL: duração da sessão. Com o refresh deslizante no /me, o usuário
// ativo permanece logado até fazer logoff (a sessão só expira por inatividade
// prolongada - 30 dias sem abrir o workspace).
const sessionTTL = 30 * 24 * time.Hour

// ---------------------------------------------------------------------------
// Configuração (ambiente)
// ---------------------------------------------------------------------------

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func kcURL() string {
	return strings.TrimRight(envOr("KC_URL", "http://keycloak.unifique-infra.svc.cluster.local:8080"), "/")
}

func kcRealm() string { return envOr("KC_REALM", "unifique") }

func kcAdminRealm() string { return envOr("KC_ADMIN_REALM", "master") }

func kcClientID() string { return envOr("KC_CLIENT_ID", "unifique-workspace") }

func kcClientSecret() string { return os.Getenv("KC_CLIENT_SECRET") }

func kcAdminUser() string { return envOr("KC_BOOTSTRAP_ADMIN_USERNAME", "admin") }

func kcAdminPass() string { return os.Getenv("KC_BOOTSTRAP_ADMIN_PASSWORD") }

func sessionSecret() string { return os.Getenv("SESSION_SECRET") }

// ---------------------------------------------------------------------------
// Token de admin do Keycloak (realm master, admin-cli + password grant).
// Cacheado até pouco antes de expirar.
// ---------------------------------------------------------------------------

var (
	mtMu     sync.Mutex
	mtToken  string
	mtExpiry time.Time
)

func masterToken() (string, error) {
	mtMu.Lock()
	defer mtMu.Unlock()
	if mtToken != "" && time.Now().Before(mtExpiry) {
		return mtToken, nil
	}
	form := url.Values{}
	form.Set("grant_type", "password")
	form.Set("client_id", "admin-cli")
	form.Set("username", kcAdminUser())
	form.Set("password", kcAdminPass())
	status, body, err := postForm(kcURL()+"/realms/"+kcAdminRealm()+"/protocol/openid-connect/token", form)
	if err != nil {
		return "", err
	}
	if status != http.StatusOK {
		return "", errors.New("keycloak: falha ao obter token de admin")
	}
	tok, _ := body["access_token"].(string)
	exp := 60
	if e, ok := body["expires_in"].(float64); ok && e > 30 {
		exp = int(e) - 30
	}
	mtToken = tok
	mtExpiry = time.Now().Add(time.Duration(exp) * time.Second)
	return mtToken, nil
}

// ---------------------------------------------------------------------------
// Helpers HTTP (stdlib apenas)
// ---------------------------------------------------------------------------

func postForm(rawurl string, form url.Values) (int, map[string]any, error) {
	resp, err := http.Post(rawurl, "application/x-www-form-urlencoded", strings.NewReader(form.Encode()))
	if err != nil {
		return 0, nil, err
	}
	defer func() { _ = resp.Body.Close() }()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	var m map[string]any
	_ = json.Unmarshal(raw, &m)
	if m == nil {
		m = map[string]any{}
	}
	return resp.StatusCode, m, nil
}

func doJSON(method, rawurl, token string, body any) (int, map[string]any, error) {
	var rdr io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			return 0, nil, err
		}
		rdr = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, rawurl, rdr)
	if err != nil {
		return 0, nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer func() { _ = resp.Body.Close() }()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	var m map[string]any
	_ = json.Unmarshal(raw, &m)
	if m == nil {
		m = map[string]any{}
	}
	if resp.StatusCode == http.StatusCreated && resp.Header.Get("Location") != "" {
		loc, err := resp.Location()
		if err == nil {
			_, id, found := strings.Cut(loc.Path, "/users/")
			if found && id != "" && !strings.Contains(id, "/") {
				m["createdSubject"] = id
			}
		}
	}
	return resp.StatusCode, m, nil
}

// decodeJWTPayload decodifica o payload de um JWT sem validar assinatura
// (usado apenas para ler claims do id_token já recebido do Keycloak).
func decodeJWTPayload(tok string) map[string]any {
	parts := strings.Split(tok, ".")
	if len(parts) < 2 {
		return nil
	}
	payload := parts[1]
	if b, err := base64.RawURLEncoding.DecodeString(payload); err == nil {
		var m map[string]any
		_ = json.Unmarshal(b, &m)
		return m
	}
	return nil
}

// ---------------------------------------------------------------------------
// Sessão: JWT HS256 próprio em cookie httpOnly
// ---------------------------------------------------------------------------

func b64url(b []byte) string { return base64.RawURLEncoding.EncodeToString(b) }

func signHS256(payload, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	return b64url(mac.Sum(nil))
}

type sessionClaims struct {
	Identity string `json:"identity,omitempty"`
	Sub      string `json:"sub"` // e-mail
	Name     string `json:"name"`
	Exp      int64  `json:"exp"`
	Iat      int64  `json:"iat"`
}

func issueSession(w http.ResponseWriter, email, name, identity string) error {
	sec := sessionSecret()
	if sec == "" {
		return errors.New("SESSION_SECRET não configurado")
	}
	now := time.Now()
	claims := sessionClaims{Identity: identity, Sub: email, Name: name, Iat: now.Unix(), Exp: now.Add(sessionTTL).Unix()}
	h := b64url([]byte(`{"alg":"HS256","typ":"JWT"}`))
	p := b64url(mustJSON(claims))
	sig := signHS256(h+"."+p, sec)
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookie,
		Value:    h + "." + p + "." + sig,
		Path:     "/",
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   int(sessionTTL.Seconds()),
	})
	return nil
}

func validateSession(r *http.Request) (*sessionClaims, bool) {
	c, err := r.Cookie(sessionCookie)
	if sessionSecret() == "" || err != nil || c.Value == "" {
		return nil, false
	}
	parts := strings.Split(c.Value, ".")
	if len(parts) != 3 {
		return nil, false
	}
	expect := signHS256(parts[0]+"."+parts[1], sessionSecret())
	if !hmac.Equal([]byte(parts[2]), []byte(expect)) {
		return nil, false
	}
	payload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, false
	}
	var cl sessionClaims
	if err := json.Unmarshal(payload, &cl); err != nil {
		return nil, false
	}
	if cl.Sub == "" || time.Now().Unix() >= cl.Exp {
		return nil, false
	}
	return &cl, true
}

func clearSession(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name: sessionCookie, Value: "", Path: "/", HttpOnly: true,
		Secure: true, SameSite: http.SameSiteLaxMode, MaxAge: -1,
	})
}

func mustJSON(v any) []byte {
	b, _ := json.Marshal(v)
	return b
}

func jsonError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// ---------------------------------------------------------------------------
// Signup
// ---------------------------------------------------------------------------

type signupRequest struct {
	Name         string `json:"name"`
	Email        string `json:"email"`
	Password     string `json:"password"`
	Organization string `json:"organization"`
	Subdomain    string `json:"subdomain"`
	TeamSize     string `json:"teamSize"`
	Plan         string `json:"plan"`
	Billing      string `json:"billing"`
}

func splitName(full string) (string, string) {
	parts := strings.Fields(full)
	if len(parts) == 0 {
		return "", ""
	}
	if len(parts) == 1 {
		return parts[0], ""
	}
	return parts[0], strings.Join(parts[1:], " ")
}

func attrList(v string) []string { return []string{v} }

// SignupHandler cria a conta no Keycloak e já abre a sessão.
func SignupHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		jsonError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req signupRequest
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		jsonError(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}
	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Organization = strings.TrimSpace(req.Organization)
	req.Subdomain = strings.ToLower(strings.TrimSpace(req.Subdomain))

	if len(req.Name) < 3 {
		jsonError(w, http.StatusBadRequest, "informe o nome completo")
		return
	}
	if !validEmail(req.Email) {
		jsonError(w, http.StatusBadRequest, "e-mail inválido")
		return
	}
	if len(req.Password) < 8 {
		jsonError(w, http.StatusBadRequest, "a senha deve ter no mínimo 8 caracteres")
		return
	}
	if len(req.Organization) < 2 {
		jsonError(w, http.StatusBadRequest, "informe o nome da organização")
		return
	}
	if !validSubdomain(req.Subdomain) {
		jsonError(w, http.StatusBadRequest, "endereço de workspace inválido")
		return
	}
	if !validPlan(req.Plan) {
		jsonError(w, http.StatusBadRequest, "plano inválido")
		return
	}
	if strings.TrimSpace(req.TeamSize) == "" {
		jsonError(w, http.StatusBadRequest, "informe o número de usuários")
		return
	}
	if req.Billing != "monthly" && req.Billing != "annual" {
		req.Billing = "annual"
	}

	tok, err := masterToken()
	if err != nil {
		jsonError(w, http.StatusServiceUnavailable, "serviço de contas indisponível, tente novamente")
		return
	}
	first, last := splitName(req.Name)
	body := map[string]any{
		"username":      req.Email,
		"email":         req.Email,
		"firstName":     first,
		"lastName":      last,
		"enabled":       true,
		"emailVerified": true,
		"attributes": map[string]any{
			"organization": attrList(req.Organization),
			"subdomain":    attrList(req.Subdomain),
			"plan":         attrList(req.Plan),
			"billing":      attrList(req.Billing),
			"teamSize":     attrList(req.TeamSize),
		},
		"credentials": []map[string]any{
			{"type": "password", "value": req.Password, "temporary": false},
		},
	}
	status, respBody, err := doJSON(http.MethodPost, kcURL()+"/admin/realms/"+kcRealm()+"/users", tok, body)
	if err != nil {
		jsonError(w, http.StatusServiceUnavailable, "serviço de contas indisponível, tente novamente")
		return
	}
	switch status {
	case http.StatusCreated:
		// persiste o plano/org/subdomínio no postgres e abre a sessão
		storePlan(req.Email, req.Plan, req.Organization, req.Subdomain)
		identity, _ := respBody["createdSubject"].(string)
		if err := issueSession(w, req.Email, req.Name, identity); err != nil {
			jsonError(w, http.StatusInternalServerError, "não foi possível iniciar a sessão")
			return
		}
		writeJSON(w, http.StatusCreated, map[string]any{
			"status":  "created",
			"account": map[string]any{"email": req.Email, "name": req.Name, "organization": req.Organization, "subdomain": req.Subdomain, "plan": req.Plan},
		})
	case http.StatusConflict, http.StatusUnprocessableEntity:
		jsonError(w, http.StatusConflict, "este e-mail já possui conta no Unifique Workspace")
	case http.StatusUnauthorized, http.StatusForbidden:
		jsonError(w, http.StatusServiceUnavailable, "serviço de contas indisponível, tente novamente")
	default:
		_ = respBody
		jsonError(w, http.StatusBadRequest, "não foi possível criar a conta, verifique os dados")
	}
}

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginHandler valida as credenciais no Keycloak (password grant) e abre a
// sessão. O cliente nunca fala com o Keycloak diretamente.
func LoginHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		jsonError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	var req loginRequest
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		jsonError(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if !validEmail(email) || req.Password == "" {
		jsonError(w, http.StatusBadRequest, "informe e-mail e senha")
		return
	}
	form := url.Values{}
	form.Set("grant_type", "password")
	form.Set("client_id", kcClientID())
	form.Set("client_secret", kcClientSecret())
	form.Set("username", email)
	form.Set("password", req.Password)
	form.Set("scope", "openid email profile")

	status, body, err := postForm(kcURL()+"/realms/"+kcRealm()+"/protocol/openid-connect/token", form)
	if err != nil {
		jsonError(w, http.StatusServiceUnavailable, "serviço de contas indisponível, tente novamente")
		return
	}
	if status != http.StatusOK {
		// 400 invalid_grant (credenciais), 403 (locked), etc.
		jsonError(w, http.StatusUnauthorized, "e-mail ou senha incorretos")
		return
	}
	name := email
	identity := ""
	if idTok, ok := body["id_token"].(string); ok {
		if claims := decodeJWTPayload(idTok); claims != nil {
			identity, _ = claims["sub"].(string)
			if fn, ok := claims["given_name"].(string); ok && fn != "" {
				ln, _ := claims["family_name"].(string)
				name = strings.TrimSpace(fn + " " + ln)
			} else if n, ok := claims["name"].(string); ok && n != "" {
				name = n
			}
		}
	}
	if err := issueSession(w, email, name, identity); err != nil {
		jsonError(w, http.StatusInternalServerError, "não foi possível iniciar a sessão")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"status": "authenticated", "user": map[string]any{"email": email, "name": name}})
}

// ---------------------------------------------------------------------------
// Me / Logout
// ---------------------------------------------------------------------------

// MeHandler retorna o usuário da sessão atual (cookie httpOnly) e o plano.
// O plano vem do postgres (store); o nome vem da sessão.
func MeHandler(w http.ResponseWriter, r *http.Request) {
	cl, ok := validateSession(r)
	if !ok {
		writeJSON(w, http.StatusOK, map[string]any{"authenticated": false})
		return
	}
	plan, found := getStoredPlan(cl.Sub)
	if !found || plan == "" {
		plan = "gratuito"
	}
	// Refresh deslizante: estende a sessão a cada carregamento do workspace.
	// O usuário ativo só sai fazendo logoff (a sessão não expira por uso).
	_ = issueSession(w, cl.Sub, cl.Name, cl.Identity)
	writeJSON(w, http.StatusOK, map[string]any{
		"authenticated": true,
		"user":          map[string]any{"email": cl.Sub, "name": cl.Name, "plan": plan},
	})
}

// SessionEmail retorna o e-mail do usuário autenticado (cookie de sessão).
// Usado pelos apps de produtividade para escopar os dados por dono.
func SessionEmail(r *http.Request) (string, bool) {
	cl, ok := validateSession(r)
	if !ok {
		return "", false
	}
	return cl.Sub, true
}

// SessionName retorna o nome de exibição do usuário autenticado (cookie de
// sessão). Usado, por exemplo, para assinar mensagens no UW Chat.
func SessionName(r *http.Request) (string, bool) {
	cl, ok := validateSession(r)
	if !ok {
		return "", false
	}
	return cl.Name, true
}

// LogoutHandler encerra a sessão.
func LogoutHandler(w http.ResponseWriter, r *http.Request) {
	clearSession(w)
	writeJSON(w, http.StatusOK, map[string]any{"status": "logged_out"})
}

// Identity returns the immutable Keycloak subject from a signed UW session.
func Identity(r *http.Request) (string, string, bool) {
	cl, ok := validateSession(r)
	if !ok {
		return "", "", false
	}
	return cl.Identity, cl.Name, true
}

// MailRecipient resolves only a single exact, enabled Workspace account.
func MailRecipient(r *http.Request, email string) (string, error) {
	tok, err := masterToken()
	if err != nil {
		return "", err
	}
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, kcURL()+"/admin/realms/"+kcRealm()+"/users?exact=true&max=2&email="+url.QueryEscape(email), nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+tok)
	res, err := (&http.Client{Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}).Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	var users []struct {
		ID, Email string
		Enabled   bool
	}
	if res.StatusCode != 200 || json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&users) != nil {
		return "", errors.New("directory unavailable")
	}
	if len(users) != 1 || !users[0].Enabled || !strings.EqualFold(users[0].Email, email) {
		return "", nil
	}
	return users[0].ID, nil
}

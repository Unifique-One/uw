// Package signup implementa a criação real de contas (onboarding) do
// Unifique Workspace. Valida os dados, aplica hash de senha (bcrypt),
// detecta duplicidades (e-mail e subdomínio) e registra a conta.
//
// Observação: o armazenamento é mantido em memória para este MVP. Em
// produção, a persistência deve usar um banco de dados dedicado (com volume)
// e a autenticação deve ser delegada ao Keycloak (SSO/OIDC).
package signup

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/bcrypt"
)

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

type account struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	Email        string `json:"email"`
	Organization string `json:"organization"`
	Subdomain    string `json:"subdomain"`
	TeamSize     string `json:"teamSize"`
	Plan         string `json:"plan"`
	Billing      string `json:"billing"`
	CreatedAt    string `json:"createdAt"`

	passwordHash string `json:"-"`
}

var (
	mu       sync.RWMutex
	accounts = make(map[string]account) // chave: e-mail normalizado
)

var (
	emailRe     = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
	subdomainRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$`)
	validPlans  = map[string]bool{"essencial": true, "profissional": true, "premium": true, "empresarial": true}
)

func newID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return "uw_" + hex.EncodeToString(b)
}

func jsonError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

// Handler processa POST /signup (e /api/signup) para criação de contas.
func Handler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		jsonError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var req signupRequest
	dec := json.NewDecoder(r.Body)
	if err := dec.Decode(&req); err != nil {
		jsonError(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Organization = strings.TrimSpace(req.Organization)
	req.Subdomain = strings.ToLower(strings.TrimSpace(req.Subdomain))

	// Validações reais.
	if len(req.Name) < 3 {
		jsonError(w, http.StatusBadRequest, "informe o nome completo")
		return
	}
	if !emailRe.MatchString(req.Email) {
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
	if !subdomainRe.MatchString(req.Subdomain) {
		jsonError(w, http.StatusBadRequest, "endereço de workspace inválido")
		return
	}
	if !validPlans[req.Plan] {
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

	// Duplicidades.
	mu.RLock()
	_, byEmail := accounts[req.Email]
	subTaken := false
	for _, a := range accounts {
		if a.Subdomain == req.Subdomain {
			subTaken = true
			break
		}
	}
	mu.RUnlock()
	if byEmail {
		jsonError(w, http.StatusConflict, "este e-mail já possui conta no Unifique Workspace")
		return
	}
	if subTaken {
		jsonError(w, http.StatusConflict, "este endereço de workspace já está em uso")
		return
	}

	// Hash real da senha (bcrypt).
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		jsonError(w, http.StatusInternalServerError, "não foi possível proteger a senha")
		return
	}

	acc := account{
		ID:           newID(),
		Name:         req.Name,
		Email:        req.Email,
		Organization: req.Organization,
		Subdomain:    req.Subdomain,
		TeamSize:     req.TeamSize,
		Plan:         req.Plan,
		Billing:      req.Billing,
		CreatedAt:    time.Now().UTC().Format(time.RFC3339),
		passwordHash: string(hash),
	}

	mu.Lock()
	accounts[req.Email] = acc
	mu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(map[string]any{
		"status":  "created",
		"account": acc, // passwordHash não é serializado (json:"-")
	})
}

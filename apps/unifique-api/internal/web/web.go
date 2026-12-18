// Package web reúne helpers HTTP usados pelos apps de produtividade
// (respostas JSON, checagem de sessão e leitura do ID pela rota).
package web

import (
	"encoding/json"
	"net/http"
	"strings"

	"unifique-api/apps/auth"
)

// JSON escreve uma resposta JSON.
func JSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// Err escreve um erro JSONpadrão.
func Err(w http.ResponseWriter, status int, msg string) {
	JSON(w, status, map[string]string{"error": msg})
}

// Session retorna o e-mail do usuário logado; se não houver sessão, responde
// 401 e retorna false.
func Session(w http.ResponseWriter, r *http.Request) (string, bool) {
	email, ok := auth.SessionEmail(r)
	if !ok {
		Err(w, http.StatusUnauthorized, "não autenticado")
		return "", false
	}
	return email, true
}

// ParseID normaliza o caminho (remove o prefixo /api quando presente e a base
// do app) e retorna o ID (item) ou true=coleção. Ex.: "/api/notes/abc" -> "abc".
func ParseID(path, base string) (string, bool) {
	p := strings.TrimPrefix(path, "/api")
	p = strings.TrimPrefix(p, base)
	p = strings.Trim(p, "/")
	if p == "" {
		return "", true
	}
	if i := strings.Index(p, "/"); i >= 0 {
		return p[:i], false
	}
	return p, false
}

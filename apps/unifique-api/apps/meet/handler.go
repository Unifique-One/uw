package meet

import (
	"fmt"
	"net/http"
)

// Handler é o stub de health do módulo meet (a lógica real de token está em
// token.go). Mantém /api/meet respondendo.
func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	switch r.Method {
	case http.MethodGet:
		w.WriteHeader(http.StatusOK)
		_, _ = fmt.Fprintf(w, `{"module": "meet", "endpoint": "health", "status": "ok"}`)
	case http.MethodPost:
		w.WriteHeader(http.StatusOK)
		_, _ = fmt.Fprintf(w, `{"module": "meet", "endpoint": "create_room", "status": "ok"}`)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
		_, _ = fmt.Fprintf(w, `{"error": "method not allowed"}`)
	}
}

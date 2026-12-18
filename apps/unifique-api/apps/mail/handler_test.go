package mail

import (
	"net/http/httptest"
	"testing"
)

func TestSessionRequired(t *testing.T) {
	for _, method := range []string{"GET", "POST"} {
		req := httptest.NewRequest(method, "/api/mail?id=other", nil)
		req.Header.Set("X-UW-Mailbox", "other@example.org")
		w := httptest.NewRecorder()
		Handler(w, req)
		if w.Code != 401 || w.Header().Get("Cache-Control") != "private, no-store" {
			t.Fatalf("unprotected %s: %d", method, w.Code)
		}
	}
}

package telemetry

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestPrivacyAndStreaming(t *testing.T) {
	for _, path := range []string{"/api/chat/private?token=private", "/private", "/drive/private"} {
		var got event
		h := observe(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(202)
			w.(http.Flusher).Flush()
			_, _ = w.Write([]byte("private"))
		}), func(e event) { got = e })
		w := httptest.NewRecorder()
		r := httptest.NewRequest("POST", path, strings.NewReader("private"))
		r.Header.Set("Cookie", "private")
		h.ServeHTTP(w, r)
		b, _ := json.Marshal(got)
		if !w.Flushed || w.Body.String() != "private" || got.Status != 202 || strings.Contains(string(b), "private") {
			t.Fatal(string(b))
		}
	}
}
func TestListener(t *testing.T) {
	for _, v := range []string{"listener.logz.io.evil", "evil.logz.io", "listener.logz.io@evil", "listener.logz.io/path"} {
		if listener.MatchString(v) {
			t.Fatal(v)
		}
	}
	if !listener.MatchString("listener.logz.io") {
		t.Fatal("listener")
	}
}

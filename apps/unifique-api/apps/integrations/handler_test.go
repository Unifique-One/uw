package integrations

import (
	"crypto"
	"crypto/hmac"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type transport func(*http.Request) (*http.Response, error)

func (f transport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestPilot(t *testing.T) {
	t.Setenv("SESSION_SECRET", "test-only")
	t.Setenv("UW_PILOT_GRANTS", `{"subject":{"tenant":"a","ai":true}}`)
	t.Setenv("UW_LITELLM_URL", "https://gateway.invalid")
	t.Setenv("UW_AI_MODEL", "bounded")
	t.Setenv("UW_AI_VIRTUAL_KEY", "private")
	g := New()
	calls := 0
	g.client.Transport = transport(func(r *http.Request) (*http.Response, error) {
		calls++
		body, _ := io.ReadAll(r.Body)
		if r.URL.String() != "https://gateway.invalid/v1/chat/completions" || r.Header.Get("Authorization") != "Bearer private" || strings.Contains(string(body), "@") || !strings.Contains(string(body), `"model":"bounded"`) {
			t.Fatal("invalid gateway request")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"choices":[{"message":{"content":"ok"}}]}`))}, nil
	})
	for _, tc := range []struct {
		id, body string
		status   int
	}{
		{"anonymous", "{}", 401}, {"", "{}", 403}, {"other", "{}", 403},
		{"subject", `{"message":"text","tenant":"b"}`, 400},
		{"subject", `{"message":"text","model":"override"}`, 400},
		{"subject", `{"message":"text"}`, 200},
	} {
		r := httptest.NewRequest("POST", "/api/ai/chat", strings.NewReader(tc.body))
		r.Header.Set("Content-Type", "application/json")
		if tc.id != "anonymous" {
			enc := base64.RawURLEncoding.EncodeToString
			payload, _ := json.Marshal(map[string]any{"identity": tc.id, "sub": "user@example.invalid", "exp": time.Now().Unix() + 60})
			token := "header." + enc(payload)
			mac := hmac.New(sha256.New, []byte("test-only"))
			mac.Write([]byte(token))
			r.AddCookie(&http.Cookie{Name: "uw_session", Value: token + "." + enc(mac.Sum(nil))})
		}
		w := httptest.NewRecorder()
		g.ServeHTTP(w, r)
		if w.Code != tc.status || strings.Contains(w.Body.String(), "private") {
			t.Fatalf("%s: %d", tc.id, w.Code)
		}
	}
	if calls != 1 {
		t.Fatal(calls)
	}
}

func TestSignedProject(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	g := &Gateway{key: key, kid: "test"}
	project := func(tenant, id string) string {
		token, err := g.sign(tenant, id, "User Example")
		if err != nil {
			t.Fatal(err)
		}
		parts := strings.Split(token, ".")
		digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
		sig, _ := base64.RawURLEncoding.DecodeString(parts[2])
		if rsa.VerifyPKCS1v15(&key.PublicKey, crypto.SHA256, digest[:], sig) != nil {
			t.Fatal("invalid signature")
		}
		b, _ := base64.RawURLEncoding.DecodeString(parts[1])
		var claims struct {
			ExternalProjectId string
			Exp               int64
			Role              string
		}
		if json.Unmarshal(b, &claims) != nil || claims.ExternalProjectId == "" || claims.Role != "EDITOR" || claims.Exp > time.Now().Unix()+120 || claims.Exp <= time.Now().Unix() {
			t.Fatal("wrong claims")
		}
		return claims.ExternalProjectId
	}
	first := project("org1", "user1")
	if first != project("org1", "user1") || first == project("org2", "user1") || first == project("org1", "user2") {
		t.Fatal("project isolation")
	}
}

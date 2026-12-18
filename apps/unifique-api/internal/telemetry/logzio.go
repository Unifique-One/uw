// Package telemetry emits only bounded operational fields to Logz.io.
package telemetry

import (
	"bytes"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync/atomic"
	"time"
)

type event struct {
	Service   string `json:"service"`
	Module    string `json:"module"`
	Status    int    `json:"http_status"`
	Duration  int64  `json:"duration_ms"`
	Timestamp string `json:"@timestamp"`
}
type response struct {
	http.ResponseWriter
	status int
}

func (w *response) Unwrap() http.ResponseWriter { return w.ResponseWriter }
func (w *response) WriteHeader(code int) {
	if code >= 200 && w.status == 0 {
		w.status = code
	}
	w.ResponseWriter.WriteHeader(code)
}
func (w *response) Write(b []byte) (int, error) {
	if w.status == 0 {
		w.status = 200
	}
	return w.ResponseWriter.Write(b)
}
func (w *response) Flush() {
	if w.status == 0 {
		w.status = 200
	}
	_ = http.NewResponseController(w.ResponseWriter).Flush()
}

func observe(next http.Handler, emit func(event)) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		module, _, _ := strings.Cut(strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api/"), "/"), "/")
		switch module {
		case "health", "auth", "drive", "docs", "chat", "meet", "calendar", "contacts", "mail", "tasks", "notes", "ai", "automate", "admin":
		default:
			module = "other"
		}
		start := time.Now()
		out := &response{ResponseWriter: w}
		done := false
		defer func() {
			if !done {
				out.status = 500
			} else if out.status == 0 {
				out.status = 200
			}
			emit(event{"unifique-api", module, out.status, time.Since(start).Milliseconds(), time.Now().UTC().Format(time.RFC3339Nano)})
		}()
		next.ServeHTTP(out, r)
		done = true
	})
}

var listener = regexp.MustCompile(`^listener(?:-[a-z0-9]+)*\.logz\.io$`)

func Wrap(next http.Handler) http.Handler {
	host, token := os.Getenv("LOGZIO_LISTENER"), os.Getenv("LOGZIO_LOGS_TOKEN")
	if host == "" && token == "" {
		return next
	}
	if !listener.MatchString(host) || token == "" {
		log.Print("Logz.io desativado por configuração incompleta ou inválida")
		return next
	}
	endpoint := "https://" + host + ":8071?type=uw-api&token=" + url.QueryEscape(token)
	client := &http.Client{Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	queue := make(chan event, 1024)
	var dropped atomic.Uint64
	go func() {
		timer := time.NewTicker(time.Second)
		for range timer.C {
			n := len(queue)
			if n > 0 {
				var buf bytes.Buffer
				enc := json.NewEncoder(&buf)
				for i := 0; i < n; i++ {
					_ = enc.Encode(<-queue)
				}
				res, err := client.Post(endpoint, "application/json", &buf)
				if err == nil {
					_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
					res.Body.Close()
				}
				if err != nil || res.StatusCode/100 != 2 {
					dropped.Add(uint64(n))
				}
			}
			if count := dropped.Swap(0); count > 0 {
				log.Printf("Logz.io: %d eventos descartados", count)
			}
		}
	}()
	return observe(next, func(e event) {
		select {
		case queue <- e:
		default:
			dropped.Add(1)
		}
	})
}

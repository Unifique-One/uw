// Package chat implementa o UW Chat: mensagens diretas (DM) em tempo real,
// com persistência em postgres e push via Server-Sent Events (SSE).
package chat

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"unifique-api/apps/auth"
	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

// hub mantém os streams SSE abertos por e-mail de usuário.
type hub struct {
	mu   sync.Mutex
	subs map[string]map[chan string]struct{}
}

var chatHub = &hub{subs: map[string]map[chan string]struct{}{}}

func (h *hub) subscribe(email string) chan string {
	h.mu.Lock()
	defer h.mu.Unlock()
	ch := make(chan string, 16)
	if h.subs[email] == nil {
		h.subs[email] = map[chan string]struct{}{}
	}
	h.subs[email][ch] = struct{}{}
	return ch
}

func (h *hub) unsubscribe(email string, ch chan string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if m := h.subs[email]; m != nil {
		delete(m, ch)
		close(ch)
		if len(m) == 0 {
			delete(h.subs, email)
		}
	}
}

func (h *hub) publish(email, msg string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if m := h.subs[email]; m != nil {
		for ch := range m {
			select {
			case ch <- msg:
			default: // buffer cheio: descarta (cliente ressincroniza ao recarregar)
			}
		}
	}
}

// Handler roteia /api/chat e subcaminhos (o Traefik remove o prefixo /api):
//   - GET  /api/chat/conversations -> conversas recentes
//   - GET  /api/chat/messages?with=email -> histórico da conversa
//   - POST /api/chat/messages      -> envia DM {to, body}
//   - GET  /api/chat/stream        -> SSE (tempo real)
func Handler(w http.ResponseWriter, r *http.Request) {
	p := strings.TrimPrefix(r.URL.Path, "/api")
	p = strings.TrimPrefix(p, "/chat")
	p = strings.Trim(p, "/")

	switch {
	case p == "stream" && r.Method == http.MethodGet:
		streamHandler(w, r)
	case p == "conversations" && r.Method == http.MethodGet:
		conversationsHandler(w, r)
	case p == "messages" && r.Method == http.MethodGet:
		historyHandler(w, r)
	case p == "messages" && r.Method == http.MethodPost:
		sendHandler(w, r)
	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}

func sendHandler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	senderName, _ := auth.SessionName(r)
	var req struct {
		To   string `json:"to"`
		Body string `json:"body"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}
	to := strings.ToLower(strings.TrimSpace(req.To))
	body := strings.TrimSpace(req.Body)
	if to == "" || !strings.Contains(to, "@") {
		web.Err(w, http.StatusBadRequest, "informe um destinatário válido")
		return
	}
	if body == "" {
		web.Err(w, http.StatusBadRequest, "mensagem vazia")
		return
	}
	if len(body) > 4000 {
		web.Err(w, http.StatusBadRequest, "mensagem muito longa")
		return
	}
	if to == email {
		web.Err(w, http.StatusBadRequest, "você não pode enviar mensagem para si mesmo")
		return
	}
	if senderName == "" {
		senderName = strings.SplitN(email, "@", 2)[0]
	}
	m, err := appstore.SendMessage(email, senderName, to, body)
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao enviar a mensagem")
		return
	}
	payload, _ := json.Marshal(m)
	s := string(payload)
	chatHub.publish(to, s)   // tempo real para o destinatário
	chatHub.publish(email, s) // sincroniza as outras abas do remetente
	web.JSON(w, http.StatusCreated, map[string]any{"message": m})
}

func historyHandler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	other := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("with")))
	if other == "" {
		web.Err(w, http.StatusBadRequest, "informe a conversa (with=email)")
		return
	}
	msgs, err := appstore.ListMessages(email, other, 200)
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao carregar as mensagens")
		return
	}
	web.JSON(w, http.StatusOK, map[string]any{"messages": msgs})
}

func conversationsHandler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	convs, err := appstore.ListConversations(email)
	if err != nil {
		web.Err(w, http.StatusInternalServerError, "falha ao carregar as conversas")
		return
	}
	web.JSON(w, http.StatusOK, map[string]any{"conversations": convs})
}

// streamHandler mantém um canal SSE aberto para push de mensagens em tempo real.
func streamHandler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	flusher, ok := w.(http.Flusher)
	if !ok {
		web.Err(w, http.StatusInternalServerError, "streaming não suportado")
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	ch := chatHub.subscribe(email)
	defer chatHub.unsubscribe(email, ch)
	if _, err := fmt.Fprintf(w, ": connected\n\n"); err != nil {
		return
	}
	flusher.Flush()

	ping := time.NewTicker(25 * time.Second)
	defer ping.Stop()
	ctx := r.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ping.C:
			if _, err := fmt.Fprintf(w, ": ping\n\n"); err != nil {
				return
			}
			flusher.Flush()
		case msg, open := <-ch:
			if !open {
				return
			}
			if _, err := fmt.Fprintf(w, "data: %s\n\n", msg); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}
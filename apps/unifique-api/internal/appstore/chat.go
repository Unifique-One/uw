package appstore

import (
	"errors"
	"sort"
	"time"
)

// ChatMessage é uma mensagem direta (DM) entre duas contas.
type ChatMessage struct {
	ID             string    `json:"id"`
	SenderEmail    string    `json:"senderEmail"`
	SenderName     string    `json:"senderName"`
	RecipientEmail string    `json:"recipientEmail"`
	Body           string    `json:"body"`
	CreatedAt      time.Time `json:"createdAt"`
}

// ChatConversation resume uma conversa de DM (outra ponta + última mensagem).
type ChatConversation struct {
	Other       string    `json:"other"`
	OtherName   string    `json:"otherName"`
	LastMessage string    `json:"lastMessage"`
	LastAt      time.Time `json:"lastAt"`
}

var errStore = errors.New("store indisponível")

// SendMessage persiste uma mensagem direta.
func SendMessage(senderEmail, senderName, recipientEmail, body string) (ChatMessage, error) {
	if !ready() {
		return ChatMessage{}, errStore
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var m ChatMessage
	err := pool.QueryRow(ctx, `INSERT INTO chat_messages (sender_email, sender_name, recipient_email, body)
		VALUES ($1,$2,$3,$4)
		RETURNING id, sender_email, sender_name, recipient_email, body, created_at`,
		senderEmail, senderName, recipientEmail, body).
		Scan(&m.ID, &m.SenderEmail, &m.SenderName, &m.RecipientEmail, &m.Body, &m.CreatedAt)
	return m, err
}

// ListMessages retorna as mensagens entre duas contas, em ordem cronológica
// (asc), trazendo as mais recentes dentro do limite.
func ListMessages(email, other string, limit int) ([]ChatMessage, error) {
	if !ready() {
		return nil, errStore
	}
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id, sender_email, sender_name, recipient_email, body, created_at
		FROM chat_messages
		WHERE (sender_email=$1 AND recipient_email=$2) OR (sender_email=$2 AND recipient_email=$1)
		ORDER BY created_at DESC LIMIT $3`, email, other, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ChatMessage{}
	for rows.Next() {
		var m ChatMessage
		if err := rows.Scan(&m.ID, &m.SenderEmail, &m.SenderName, &m.RecipientEmail, &m.Body, &m.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	// Inverte para ordem cronológica (mais antigas -> mais recentes).
	for i, j := 0, len(out)-1; i < j; i, j = i+1, j-1 {
		out[i], out[j] = out[j], out[i]
	}
	return out, nil
}

// ListConversations resume as conversas recentes do usuário (outra ponta +
// última mensagem), ordenadas da mais recente para a mais antiga.
func ListConversations(email string) ([]ChatConversation, error) {
	if !ready() {
		return nil, errStore
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT sender_email, sender_name, recipient_email, body, created_at
		FROM chat_messages WHERE sender_email=$1 OR recipient_email=$1
		ORDER BY created_at DESC LIMIT 2000`, email)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	type agg struct {
		conv ChatConversation
		init bool
	}
	byOther := map[string]*agg{}
	var order []string
	for rows.Next() {
		var senderEmail, senderName, recipientEmail, body string
		var createdAt time.Time
		if err := rows.Scan(&senderEmail, &senderName, &recipientEmail, &body, &createdAt); err != nil {
			return nil, err
		}
		other := recipientEmail
		otherName := ""
		if senderEmail != email {
			other = senderEmail
			otherName = senderName
		}
		a := byOther[other]
		if a == nil {
			a = &agg{}
			byOther[other] = a
			order = append(order, other)
		}
		if !a.init {
			a.init = true
			a.conv.Other = other
		}
		// Linhas vêm em ordem decrescente; mantém a mais recente.
		if a.conv.LastAt.IsZero() || createdAt.After(a.conv.LastAt) {
			a.conv.LastAt = createdAt
			a.conv.LastMessage = body
		}
		if otherName != "" && a.conv.OtherName == "" {
			a.conv.OtherName = otherName
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	out := make([]ChatConversation, 0, len(order))
	for _, o := range order {
		out = append(out, byOther[o].conv)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].LastAt.After(out[j].LastAt) })
	return out, nil
}
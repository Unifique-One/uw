// Package mail delivers private messages between accounts of the Workspace realm.
package mail

import (
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"io"
	"net/http"
	"net/mail"
	"sort"
	"strings"
	"time"
	"unifique-api/apps/auth"
	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type command struct {
	Action  string `json:"action"`
	ID      string `json:"id"`
	To      string `json:"to"`
	Subject string `json:"subject"`
	Body    string `json:"body"`
}
type message struct {
	ID      string    `json:"id"`
	From    string    `json:"from"`
	To      string    `json:"to"`
	Subject string    `json:"subject"`
	Body    string    `json:"body"`
	Folder  string    `json:"folder"`
	Unread  bool      `json:"unread"`
	Starred bool      `json:"starred"`
	Date    time.Time `json:"date"`
}

func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	owner, _, ok := auth.Identity(r)
	if !ok || owner == "" {
		web.Err(w, 401, "Entre novamente para ativar sua caixa pessoal.")
		return
	}
	email, _ := auth.SessionEmail(r)
	if expected := r.Header.Get("X-UW-Mailbox"); expected != "" && expected != email {
		web.Err(w, 409, "Sua conta mudou. Recarregue a página.")
		return
	}
	if email == "" {
		web.Err(w, 401, "Sessão inválida.")
		return
	}
	if path := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/api"), "/"); path != "/mail" {
		web.Err(w, 404, "Rota indisponível.")
		return
	}
	if r.Method != "GET" && r.Method != "POST" {
		web.Err(w, 405, "Método inválido.")
		return
	}
	if r.Method == "POST" && (strings.Split(r.Header.Get("Content-Type"), ";")[0] != "application/json" || r.Header.Get("Sec-Fetch-Site") == "cross-site") {
		web.Err(w, 403, "Origem ou formato inválido.")
		return
	}
	if err := handle(w, r, owner, email); err != nil {
		web.Err(w, 503, "Não foi possível consultar a caixa ou o diretório. Tente novamente.")
	}
}
func handle(w http.ResponseWriter, r *http.Request, owner, email string) error {
	ctx := r.Context()
	var c command
	var recipient string
	if r.Method == "POST" {
		d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10))
		d.DisallowUnknownFields()
		if d.Decode(&c) != nil || d.Decode(&struct{}{}) != io.EOF || len(c.Subject) > 500 || len(c.To) > 254 || len(c.Body) > 100000 || strings.ContainsAny(c.To+c.Subject, "\r\n\x00") || strings.ContainsRune(c.Body, 0) {
			web.Err(w, 400, "Verifique os campos e o tamanho da mensagem.")
			return nil
		}
		c.To = strings.ToLower(strings.TrimSpace(c.To))
		if c.Action == "send" {
			addr, err := mail.ParseAddress(c.To)
			if err != nil || addr.Address != c.To || strings.TrimSpace(c.Body) == "" {
				web.Err(w, 400, "Informe um destinatário e escreva uma mensagem.")
				return nil
			}
			recipient, err = auth.MailRecipient(r, c.To)
			if err != nil {
				return err
			}
			if recipient == "" {
				web.Err(w, 422, "A entrega está disponível apenas para contas ativas do Workspace.")
				return nil
			}
		}
	}
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if r.Method == "GET" {
		id := r.URL.Query().Get("id")
		if id != "" {
			var m message
			err = tx.QueryRow(ctx, "SELECT id,sender,recipient,subject,body,folder,unread,starred,created_at FROM uw_mail WHERE owner_id=$1 AND id::text=$2", owner, id).Scan(&m.ID, &m.From, &m.To, &m.Subject, &m.Body, &m.Folder, &m.Unread, &m.Starred, &m.Date)
			if errors.Is(err, pgx.ErrNoRows) {
				web.Err(w, 404, "Mensagem indisponível.")
				return nil
			}
			if err != nil {
				return err
			}
			web.JSON(w, 200, m)
			return nil
		}
		rows, err := tx.Query(ctx, "SELECT id,sender,recipient,subject,left(body,100),folder,unread,starred,created_at FROM uw_mail WHERE owner_id=$1 ORDER BY created_at DESC,id DESC", owner)
		if err != nil {
			return err
		}
		defer rows.Close()
		list := []message{}
		for rows.Next() {
			var m message
			if err := rows.Scan(&m.ID, &m.From, &m.To, &m.Subject, &m.Body, &m.Folder, &m.Unread, &m.Starred, &m.Date); err != nil {
				return err
			}
			list = append(list, m)
		}
		if rows.Err() != nil {
			return rows.Err()
		}
		web.JSON(w, 200, map[string]any{"email": email, "messages": list})
		return nil
	}
	if c.Action == "send" || c.Action == "draft" {
		if c.ID != "" {
			tag, err := tx.Exec(ctx, "DELETE FROM uw_mail WHERE owner_id=$1 AND id::text=$2 AND folder='draft'", owner, c.ID)
			if err != nil {
				return err
			}
			if tag.RowsAffected() != 1 {
				web.Err(w, 404, "Rascunho indisponível.")
				return nil
			}
		}
		// Lock both mailboxes in a stable order before checking capacity.
		owners := []string{owner}
		if recipient != "" && recipient != owner {
			owners = append(owners, recipient)
		}
		sort.Strings(owners)
		for _, id := range owners {
			if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 711))", id); err != nil {
				return err
			}
			var count, used int64
			if err := tx.QueryRow(ctx, "SELECT count(*),coalesce(sum(octet_length(body)),0) FROM uw_mail WHERE owner_id=$1", id).Scan(&count, &used); err != nil {
				return err
			}
			copies := int64(1)
			if recipient == owner {
				copies = 2
			}
			if count+copies > 2000 || used+copies*int64(len(c.Body)) > 20<<20 {
				web.Err(w, 409, "Uma das caixas atingiu o limite de mensagens ou espaço.")
				return nil
			}
		}
		folder := "draft"
		if c.Action == "send" {
			folder = "sent"
		}
		_, err = tx.Exec(ctx, "INSERT INTO uw_mail(owner_id,sender,recipient,subject,body,folder,original,unread) VALUES($1,$2,$3,$4,$5,$6,$6,false)", owner, email, c.To, c.Subject, c.Body, folder)
		if err == nil && folder == "sent" {
			_, err = tx.Exec(ctx, "INSERT INTO uw_mail(owner_id,sender,recipient,subject,body,folder,original,unread) VALUES($1,$2,$3,$4,$5,'inbox','inbox',true)", recipient, email, c.To, c.Subject, c.Body)
		}
		if err != nil {
			return err
		}
	} else {
		query := map[string]string{
			"star": "UPDATE uw_mail SET starred=NOT starred", "read": "UPDATE uw_mail SET unread=false", "unread": "UPDATE uw_mail SET unread=true",
			"archive": "UPDATE uw_mail SET folder='archive'", "spam": "UPDATE uw_mail SET folder='spam'", "trash": "UPDATE uw_mail SET folder='trash'", "restore": "UPDATE uw_mail SET folder=original", "purge": "DELETE FROM uw_mail",
		}[c.Action]
		if query == "" || c.ID == "" {
			web.Err(w, 400, "Ação inválida.")
			return nil
		}
		query += " WHERE owner_id=$1 AND id::text=$2"
		if c.Action == "purge" {
			query += " AND folder='trash'"
		}
		tag, err := tx.Exec(ctx, query, owner, c.ID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() != 1 {
			web.Err(w, 404, "Mensagem indisponível.")
			return nil
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	web.JSON(w, 200, map[string]bool{"ok": true})
	return nil
}

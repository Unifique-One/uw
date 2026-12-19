// Package appstore é a camada de dados dos apps do Workspace, persistida em
// postgres (banco "workspace"). Dados pessoais são escopados por e-mail do
// dono da sessão; salas temporárias do Meet usam dono + lista de convidados.
package appstore

import (
	"context"
	"errors"
	"log"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var pool *pgxpool.Pool

// ErrNotFound indica registro inexistente (ou de outro dono).
var ErrNotFound = errors.New("não encontrado")

// Init conecta ao postgres e garante o schema. Chamado no startup (main).
func Init(url string) {
	if url == "" {
		log.Printf("appstore: DATABASE_URL ausente; apps de produtividade desativados")
		return
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		log.Printf("appstore: DATABASE_URL inválida: %v", err)
		return
	}
	cfg.MaxConns = 8
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	p, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		log.Printf("appstore: falha ao criar pool: %v", err)
		return
	}
	if err := p.Ping(ctx); err != nil {
		log.Printf("appstore: ping falhou: %v", err)
		return
	}
	const ddl = `
	CREATE TABLE IF NOT EXISTS uw_mail (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        recipient TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        folder TEXT NOT NULL CHECK(folder IN ('inbox','sent','draft','archive','spam','trash')),
        original TEXT NOT NULL,
        unread BOOLEAN NOT NULL,
        starred BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS uw_mail_owner_idx ON uw_mail(owner_id,created_at DESC);
    CREATE TABLE IF NOT EXISTS notes (
		id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		email      TEXT NOT NULL,
		title      TEXT NOT NULL DEFAULT '',
		content    TEXT NOT NULL DEFAULT '',
		content_format TEXT NOT NULL DEFAULT 'legacy',
		created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	ALTER TABLE notes ADD COLUMN IF NOT EXISTS content_format TEXT NOT NULL DEFAULT 'legacy';
	CREATE INDEX IF NOT EXISTS notes_email_idx ON notes (email, updated_at DESC);
	CREATE TABLE IF NOT EXISTS notes_versions (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
		email TEXT NOT NULL,
		title TEXT NOT NULL DEFAULT '',
		content TEXT NOT NULL DEFAULT '',
		content_format TEXT NOT NULL DEFAULT 'legacy',
		created_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	ALTER TABLE notes_versions ADD COLUMN IF NOT EXISTS content_format TEXT NOT NULL DEFAULT 'legacy';
	CREATE INDEX IF NOT EXISTS notes_versions_owner_idx ON notes_versions(email, note_id, created_at DESC);

	CREATE TABLE IF NOT EXISTS calendar_events (
		id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		email       TEXT NOT NULL,
		title       TEXT NOT NULL DEFAULT '',
		description TEXT NOT NULL DEFAULT '',
		starts_at   TIMESTAMPTZ NOT NULL,
		ends_at     TIMESTAMPTZ NOT NULL,
		all_day     BOOLEAN NOT NULL DEFAULT false,
		created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
		updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS events_email_idx ON calendar_events (email, starts_at);

	CREATE TABLE IF NOT EXISTS documents (
		id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		email      TEXT NOT NULL,
		title      TEXT NOT NULL DEFAULT '',
		content    TEXT NOT NULL DEFAULT '',
		created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS documents_email_idx ON documents (email, updated_at DESC);

	CREATE TABLE IF NOT EXISTS meet_rooms (
		id          TEXT PRIMARY KEY,
		owner_email TEXT NOT NULL,
		invited     TEXT[] NOT NULL DEFAULT '{}',
		room_name   TEXT NOT NULL DEFAULT '',
		permanent   BOOLEAN NOT NULL DEFAULT false,
		access_domain TEXT NOT NULL DEFAULT '',
		created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS meet_rooms_owner_idx ON meet_rooms (owner_email, created_at DESC);
	ALTER TABLE meet_rooms ADD COLUMN IF NOT EXISTS room_name TEXT NOT NULL DEFAULT '';
	ALTER TABLE meet_rooms ADD COLUMN IF NOT EXISTS permanent BOOLEAN NOT NULL DEFAULT false;
	ALTER TABLE meet_rooms ADD COLUMN IF NOT EXISTS access_domain TEXT NOT NULL DEFAULT '';
	CREATE TABLE IF NOT EXISTS meet_room_messages (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		room_id TEXT NOT NULL REFERENCES meet_rooms(id) ON DELETE CASCADE,
		sender_email TEXT NOT NULL,
		sender_name TEXT NOT NULL DEFAULT '',
		body TEXT NOT NULL,
		reply_to UUID,
		created_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS meet_room_messages_room_idx ON meet_room_messages (room_id, created_at DESC);
	CREATE TABLE IF NOT EXISTS uw_contacts (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		owner_email TEXT NOT NULL,
		name TEXT NOT NULL,
		email TEXT NOT NULL DEFAULT '',
		phone TEXT NOT NULL DEFAULT '',
		company TEXT NOT NULL DEFAULT '',
		notes TEXT NOT NULL DEFAULT '',
		created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS uw_contacts_owner_idx ON uw_contacts (owner_email, name);
	CREATE TABLE IF NOT EXISTS uw_profiles (
		owner_email TEXT PRIMARY KEY,
		display_name TEXT NOT NULL DEFAULT '',
		status_message TEXT NOT NULL DEFAULT '',
		avatar_color TEXT NOT NULL DEFAULT '#FFDB00',
		avatar_data BYTEA,
		avatar_mime TEXT NOT NULL DEFAULT '',
		updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
	);

	CREATE TABLE IF NOT EXISTS chat_messages (
		id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		sender_email    TEXT NOT NULL,
		sender_name     TEXT NOT NULL DEFAULT '',
		recipient_email TEXT NOT NULL,
		body            TEXT NOT NULL,
		created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
	);
	CREATE INDEX IF NOT EXISTS chat_messages_pair_idx ON chat_messages (sender_email, recipient_email, created_at);
	CREATE INDEX IF NOT EXISTS chat_messages_inbox_idx ON chat_messages (recipient_email, created_at DESC);
	`
	if _, err := p.Exec(ctx, ddl); err != nil {
		log.Printf("appstore: falha no schema: %v", err)
		return
	}
	pool = p
	log.Printf("appstore: pronto (postgres) - notes, calendar, docs")
}

func ready() bool { return pool != nil }

func ctxTO() (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.Background(), 6*time.Second)
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

type Note struct {
	ID            string    `json:"id"`
	Title         string    `json:"title"`
	Content       string    `json:"content"`
	ContentFormat string    `json:"contentFormat"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

type NoteVersion struct {
	ID            string    `json:"id"`
	Title         string    `json:"title"`
	Content       string    `json:"content"`
	ContentFormat string    `json:"contentFormat"`
	CreatedAt     time.Time `json:"createdAt"`
}

func ListNotes(email string) ([]Note, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id, title, content, content_format, created_at, updated_at FROM notes WHERE email=$1 ORDER BY updated_at DESC`, email)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Note{}
	for rows.Next() {
		var n Note
		if err := rows.Scan(&n.ID, &n.Title, &n.Content, &n.ContentFormat, &n.CreatedAt, &n.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, n)
	}
	return out, rows.Err()
}

func CreateNote(email, title, content, contentFormat string) (Note, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	var n Note
	err := pool.QueryRow(ctx, `INSERT INTO notes (email, title, content, content_format) VALUES ($1,$2,$3,$4)
		RETURNING id, title, content, content_format, created_at, updated_at`, email, title, content, contentFormat).
		Scan(&n.ID, &n.Title, &n.Content, &n.ContentFormat, &n.CreatedAt, &n.UpdatedAt)
	return n, err
}

func UpdateNote(email, id, title, content, contentFormat string) (Note, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	tx, err := pool.Begin(ctx)
	if err != nil {
		return Note{}, err
	}
	defer tx.Rollback(ctx)
	var oldTitle, oldContent, oldFormat string
	err = tx.QueryRow(ctx, `SELECT title,content,content_format FROM notes WHERE email=$1 AND id=$2 FOR UPDATE`, email, id).Scan(&oldTitle, &oldContent, &oldFormat)
	if errors.Is(err, pgx.ErrNoRows) {
		return Note{}, ErrNotFound
	}
	if err != nil {
		return Note{}, err
	}
	if oldTitle != title || oldContent != content || oldFormat != contentFormat {
		if _, err := tx.Exec(ctx, `INSERT INTO notes_versions(note_id,email,title,content,content_format) VALUES($1,$2,$3,$4,$5)`, id, email, oldTitle, oldContent, oldFormat); err != nil {
			return Note{}, err
		}
	}
	var n Note
	err = tx.QueryRow(ctx, `UPDATE notes SET title=$1, content=$2, content_format=$3, updated_at=now()
		WHERE email=$4 AND id=$5
		RETURNING id, title, content, content_format, created_at, updated_at`, title, content, contentFormat, email, id).
		Scan(&n.ID, &n.Title, &n.Content, &n.ContentFormat, &n.CreatedAt, &n.UpdatedAt)
	if err != nil {
		return n, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Note{}, err
	}
	return n, nil
}

func ListNoteVersions(email, noteID string) ([]NoteVersion, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var exists bool
	if err := pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM notes WHERE email=$1 AND id=$2)`, email, noteID).Scan(&exists); err != nil {
		return nil, err
	}
	if !exists {
		return nil, ErrNotFound
	}
	rows, err := pool.Query(ctx, `SELECT v.id::text,v.title,v.content,v.content_format,v.created_at FROM notes_versions v
		JOIN notes n ON n.id=v.note_id WHERE v.email=$1 AND v.note_id=$2 AND n.email=$1
		ORDER BY v.created_at DESC LIMIT 50`, email, noteID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	versions := []NoteVersion{}
	for rows.Next() {
		var version NoteVersion
		if err := rows.Scan(&version.ID, &version.Title, &version.Content, &version.ContentFormat, &version.CreatedAt); err != nil {
			return nil, err
		}
		versions = append(versions, version)
	}
	return versions, rows.Err()
}

func RestoreNoteVersion(email, noteID, versionID string) (Note, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	tx, err := pool.Begin(ctx)
	if err != nil {
		return Note{}, err
	}
	defer tx.Rollback(ctx)
	var title, content, contentFormat string
	err = tx.QueryRow(ctx, `SELECT title,content,content_format FROM notes_versions WHERE email=$1 AND note_id=$2 AND id=$3`, email, noteID, versionID).Scan(&title, &content, &contentFormat)
	if errors.Is(err, pgx.ErrNoRows) {
		return Note{}, ErrNotFound
	}
	if err != nil {
		return Note{}, err
	}
	var currentTitle, currentContent, currentFormat string
	err = tx.QueryRow(ctx, `SELECT title,content,content_format FROM notes WHERE email=$1 AND id=$2 FOR UPDATE`, email, noteID).Scan(&currentTitle, &currentContent, &currentFormat)
	if errors.Is(err, pgx.ErrNoRows) {
		return Note{}, ErrNotFound
	}
	if err != nil {
		return Note{}, err
	}
	if currentTitle != title || currentContent != content || currentFormat != contentFormat {
		if _, err := tx.Exec(ctx, `INSERT INTO notes_versions(note_id,email,title,content,content_format) VALUES($1,$2,$3,$4,$5)`, noteID, email, currentTitle, currentContent, currentFormat); err != nil {
			return Note{}, err
		}
	}
	var note Note
	err = tx.QueryRow(ctx, `UPDATE notes SET title=$1,content=$2,content_format=$3,updated_at=now() WHERE email=$4 AND id=$5
		RETURNING id,title,content,content_format,created_at,updated_at`, title, content, contentFormat, email, noteID).
		Scan(&note.ID, &note.Title, &note.Content, &note.ContentFormat, &note.CreatedAt, &note.UpdatedAt)
	if err != nil {
		return Note{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Note{}, err
	}
	return note, nil
}

func DeleteNote(email, id string) error {
	ctx, cancel := ctxTO()
	defer cancel()
	tag, err := pool.Exec(ctx, `DELETE FROM notes WHERE email=$1 AND id=$2`, email, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// ---------------------------------------------------------------------------
// Calendar events
// ---------------------------------------------------------------------------

type Event struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	StartsAt    time.Time `json:"startsAt"`
	EndsAt      time.Time `json:"endsAt"`
	AllDay      bool      `json:"allDay"`
}

func ListEvents(email string, from, to time.Time) ([]Event, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id, title, description, starts_at, ends_at, all_day FROM calendar_events
		WHERE email=$1 AND starts_at >= $2 AND starts_at < $3 ORDER BY starts_at`, email, from, to)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Event{}
	for rows.Next() {
		var e Event
		if err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.StartsAt, &e.EndsAt, &e.AllDay); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

func CreateEvent(email string, e Event) (Event, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	var out Event
	err := pool.QueryRow(ctx, `INSERT INTO calendar_events (email, title, description, starts_at, ends_at, all_day)
		VALUES ($1,$2,$3,$4,$5,$6)
		RETURNING id, title, description, starts_at, ends_at, all_day`,
		email, e.Title, e.Description, e.StartsAt, e.EndsAt, e.AllDay).
		Scan(&out.ID, &out.Title, &out.Description, &out.StartsAt, &out.EndsAt, &out.AllDay)
	return out, err
}

func UpdateEvent(email string, e Event) (Event, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	var out Event
	err := pool.QueryRow(ctx, `UPDATE calendar_events SET title=$1, description=$2, starts_at=$3, ends_at=$4, all_day=$5, updated_at=now()
		WHERE email=$6 AND id=$7
		RETURNING id, title, description, starts_at, ends_at, all_day`,
		e.Title, e.Description, e.StartsAt, e.EndsAt, e.AllDay, email, e.ID).
		Scan(&out.ID, &out.Title, &out.Description, &out.StartsAt, &out.EndsAt, &out.AllDay)
	if errors.Is(err, pgx.ErrNoRows) {
		return out, ErrNotFound
	}
	return out, err
}

func DeleteEvent(email, id string) error {
	ctx, cancel := ctxTO()
	defer cancel()
	tag, err := pool.Exec(ctx, `DELETE FROM calendar_events WHERE email=$1 AND id=$2`, email, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

type Doc struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func ListDocs(email string) ([]Doc, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id, title, content, created_at, updated_at FROM documents WHERE email=$1 ORDER BY updated_at DESC`, email)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Doc{}
	for rows.Next() {
		var d Doc
		if err := rows.Scan(&d.ID, &d.Title, &d.Content, &d.CreatedAt, &d.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, d)
	}
	return out, rows.Err()
}

func CreateDoc(email, title, content string) (Doc, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	var d Doc
	err := pool.QueryRow(ctx, `INSERT INTO documents (email, title, content) VALUES ($1,$2,$3)
		RETURNING id, title, content, created_at, updated_at`, email, title, content).
		Scan(&d.ID, &d.Title, &d.Content, &d.CreatedAt, &d.UpdatedAt)
	return d, err
}

func UpdateDoc(email, id, title, content string) (Doc, error) {
	ctx, cancel := ctxTO()
	defer cancel()
	var d Doc
	err := pool.QueryRow(ctx, `UPDATE documents SET title=$1, content=$2, updated_at=now()
		WHERE email=$3 AND id=$4
		RETURNING id, title, content, created_at, updated_at`, title, content, email, id).
		Scan(&d.ID, &d.Title, &d.Content, &d.CreatedAt, &d.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return d, ErrNotFound
	}
	return d, err
}

func DeleteDoc(email, id string) error {
	ctx, cancel := ctxTO()
	defer cancel()
	tag, err := pool.Exec(ctx, `DELETE FROM documents WHERE email=$1 AND id=$2`, email, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// BeginApp reuses the existing application pool.
func BeginApp(ctx context.Context) (pgx.Tx, error) {
	if pool == nil {
		return nil, errors.New("database unavailable")
	}
	return pool.Begin(ctx)
}

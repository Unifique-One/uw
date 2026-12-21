package drive

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/mail"
	"path"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"unifique-api/internal/appstore"
)

const schema = `
CREATE TABLE IF NOT EXISTS drive_catalog (
 owner_email text PRIMARY KEY,
 items jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS drive_grants (
 code text PRIMARY KEY, owner_email text NOT NULL, item_id text NOT NULL, recipient text NOT NULL,
 accepted boolean NOT NULL DEFAULT false, UNIQUE(owner_email,item_id,recipient)
);
CREATE INDEX IF NOT EXISTS drive_grants_recipient ON drive_grants(recipient);
CREATE TABLE IF NOT EXISTS drive_cleanup (
 owner_email text NOT NULL, object_key text NOT NULL, PRIMARY KEY(owner_email,object_key)
);
CREATE TABLE IF NOT EXISTS drive_uploads (
 id text PRIMARY KEY, owner_email text NOT NULL, bucket_name text NOT NULL, object_key text NOT NULL,
 upload_id text NOT NULL, file_name text NOT NULL, parent_id text NOT NULL DEFAULT '', replace_id text NOT NULL DEFAULT '',
 content_type text NOT NULL DEFAULT 'application/octet-stream', size bigint NOT NULL CHECK (size > 0),
 expires_at timestamptz NOT NULL
);`

func InitCatalog(ctx context.Context) error {
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, schema); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

type revision struct {
	Object string    `json:"object"`
	Size   int64     `json:"size"`
	Date   time.Time `json:"date"`
}
type grant struct {
	Code     string `json:"code"`
	Email    string `json:"email"`
	Accepted bool   `json:"accepted"`
}
type item struct {
	Key          string     `json:"key"`
	Name         string     `json:"name"`
	Parent       string     `json:"parent"`
	Folder       bool       `json:"folder"`
	Star         bool       `json:"star"`
	Trash        bool       `json:"trash"`
	LastModified time.Time  `json:"lastModified"`
	Size         int64      `json:"size"`
	Versions     []revision `json:"versions,omitempty"`
	Grants       []grant    `json:"grants,omitempty"`
	Owner        string     `json:"owner,omitempty"`
}
type catalog map[string]*item
type command struct {
	Action  string   `json:"action"`
	IDs     []string `json:"ids"`
	Name    string   `json:"name"`
	Parent  string   `json:"parent"`
	Email   string   `json:"email"`
	Code    string   `json:"code"`
	Version string   `json:"version"`
}
type problem string

func (p problem) Error() string { return string(p) }

const invalid problem = "Operação inválida ou item indisponível."
const duplicate problem = "Já existe um item com esse nome na pasta."
const overQuota problem = "Espaço insuficiente. A lixeira e as versões anteriores também ocupam espaço."

func identifier() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b[:])
}
func validName(n string) bool {
	return n != "" && n != "." && n != ".." && utf8.ValidString(n) && len(n) <= 255 && !strings.ContainsAny(n, "/\\") && strings.IndexFunc(n, unicode.IsControl) < 0
}
func (c catalog) used() int64 {
	var n int64
	for _, f := range c {
		for _, v := range f.Versions {
			n += v.Size
		}
	}
	return n
}
func (c catalog) inside(id, root string) bool {
	for n := 0; id != "" && n <= len(c); n++ {
		if id == root {
			return true
		}
		if c[id] == nil {
			return false
		}
		id = c[id].Parent
	}
	return false
}
func (c catalog) active(id string) bool {
	for n := 0; id != "" && n <= len(c); n++ {
		f := c[id]
		if f == nil || f.Trash {
			return false
		}
		id = f.Parent
	}
	return id == ""
}
func (c catalog) destination(id string) bool { return id == "" || c.active(id) && c[id].Folder }
func (c catalog) conflict(parent, name, except string) bool {
	for _, v := range c {
		if v.Key != except && !v.Trash && v.Parent == parent && strings.EqualFold(v.Name, name) {
			return true
		}
	}
	return false
}
func (c catalog) available(parent, name string) string {
	if !c.conflict(parent, name, "") {
		return name
	}
	ext := path.Ext(name)
	if len(ext) > 40 || ext == name {
		ext = ""
	}
	base := strings.TrimSuffix(name, ext)
	for i := 2; ; i++ {
		suffix := fmt.Sprintf(" (%d)%s", i, ext)
		for len(base)+len(suffix) > 255 {
			_, size := utf8.DecodeLastRuneInString(base)
			base = base[:len(base)-size]
		}
		if !c.conflict(parent, base+suffix, "") {
			return base + suffix
		}
	}
}
func (c catalog) add(name, parent string, folder bool) *item {
	f := &item{Key: identifier(), Name: name, Parent: parent, Folder: folder, LastModified: time.Now().UTC()}
	c[f.Key] = f
	return f
}
func (f *item) push(v revision) {
	f.Versions = append([]revision{v}, f.Versions...)
	f.Size = v.Size
	f.LastModified = time.Now().UTC()
}

// Existing S3 objects stay in place. Only their logical location changes.
func (c catalog) importFiles(files []FileInfo) {
	known := map[string]bool{}
	for _, f := range c {
		for _, v := range f.Versions {
			known[v.Object] = true
		}
	}
	for _, o := range files {
		if known[o.Key] {
			continue
		}
		name := o.Name
		if !validName(name) {
			name = "Arquivo recuperado " + identifier()[:8]
		}
		f := c.add(c.available("", name), "", false)
		f.push(revision{o.Key, o.Size, o.LastModified})
		f.LastModified = o.LastModified
	}
}

func load(ctx context.Context, tx pgx.Tx, email string, lock bool) (catalog, error) {
	q := "SELECT items FROM drive_catalog WHERE owner_email=$1"
	if lock {
		_, err := tx.Exec(ctx, "INSERT INTO drive_catalog(owner_email) VALUES($1) ON CONFLICT DO NOTHING", email)
		if err != nil {
			return nil, err
		}
		q += " FOR UPDATE"
	}
	var data []byte
	err := tx.QueryRow(ctx, q, email).Scan(&data)
	if errors.Is(err, pgx.ErrNoRows) {
		return catalog{}, nil
	}
	if err != nil {
		return nil, err
	}
	var c catalog
	err = json.Unmarshal(data, &c)
	return c, err
}
func save(ctx context.Context, tx pgx.Tx, email string, c catalog) error {
	b, err := json.Marshal(c)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, "UPDATE drive_catalog SET items=$2 WHERE owner_email=$1", email, b)
	return err
}

// Each recipient must also possess the private invitation link. Reading the
// URL alone never grants access, and the URL fragment stays out of HTTP logs.
func shared(ctx context.Context, tx pgx.Tx, email string) (catalog, error) {
	rows, err := tx.Query(ctx, `SELECT owner_email,array_agg(item_id) FROM drive_grants WHERE recipient=$1 AND accepted GROUP BY owner_email`, email)
	if err != nil {
		return nil, err
	}
	groups := map[string][]string{}
	for rows.Next() {
		var owner string
		var ids []string
		if err = rows.Scan(&owner, &ids); err != nil {
			rows.Close()
			return nil, err
		}
		groups[owner] = ids
	}
	if err = rows.Err(); err != nil {
		return nil, err
	}
	out := catalog{}
	for owner, ids := range groups {
		c, e := load(ctx, tx, owner, false)
		if e != nil {
			return nil, e
		}
		for k, f := range c {
			if !c.active(k) {
				continue
			}
			for _, id := range ids {
				if c.inside(k, id) {
					f.Owner = owner
					f.Grants = nil
					if len(f.Versions) > 1 {
						f.Versions = f.Versions[:1]
					}
					out[k] = f
					break
				}
			}
		}
	}
	for _, f := range out {
		if out[f.Parent] == nil {
			f.Parent = ""
		}
	}
	return out, nil
}

func (c catalog) change(ctx context.Context, tx pgx.Tx, email string, cmd command) error {
	name := strings.TrimSpace(cmd.Name)
	if cmd.Action == "accept" {
		tag, err := tx.Exec(ctx, "UPDATE drive_grants SET accepted=true WHERE code=$1 AND recipient=$2", cmd.Code, email)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return problem("Convite inválido, revogado ou destinado a outra conta.")
		}
		return nil
	}
	if cmd.Action == "folder" {
		if !validName(name) || !c.destination(cmd.Parent) {
			return invalid
		}
		if c.conflict(cmd.Parent, name, "") {
			return duplicate
		}
		c.add(name, cmd.Parent, true)
		return nil
	}
	if len(cmd.IDs) == 0 || len(cmd.IDs) > 500 {
		return invalid
	}
	if cmd.Action == "trash" || cmd.Action == "move" || cmd.Action == "purge" {
		selected := make(map[string]bool)
		for _, id := range cmd.IDs {
			selected[id] = true
		}
		var roots []string
		for _, id := range cmd.IDs {
			if c[id] == nil {
				return invalid
			}
			parent := c[id].Parent
			for depth := 0; parent != "" && !selected[parent] && c[parent] != nil; depth++ {
				if depth >= len(c) {
					return invalid
				}
				parent = c[parent].Parent
			}
			if !selected[parent] {
				roots = append(roots, id)
			}
		}
		cmd.IDs = roots
	}
	for _, id := range cmd.IDs {
		f := c[id]
		if f == nil {
			return invalid
		}
		if cmd.Action != "restore" && cmd.Action != "purge" && !c.active(id) {
			return invalid
		}
		switch cmd.Action {
		case "star", "unstar":
			f.Star = cmd.Action == "star"
			continue
		case "rename":
			if !validName(name) {
				return invalid
			}
			if c.conflict(f.Parent, name, id) {
				return duplicate
			}
			f.Name = name
		case "move":
			if !c.destination(cmd.Parent) || c.inside(cmd.Parent, id) {
				return invalid
			}
			if c.conflict(cmd.Parent, f.Name, id) {
				return duplicate
			}
			f.Parent = cmd.Parent
		case "trash":
			f.Trash = true
			for k := range c {
				if c.inside(k, id) {
					if _, err := tx.Exec(ctx, "DELETE FROM drive_grants WHERE owner_email=$1 AND item_id=$2", email, k); err != nil {
						return err
					}
				}
			}
		case "restore":
			if !f.Trash {
				return invalid
			}
			if !c.destination(f.Parent) {
				f.Parent = ""
			}
			f.Name = c.available(f.Parent, f.Name)
			f.Trash = false
		case "purge":
			if !f.Trash {
				return invalid
			}
			var remove []string
			for k := range c {
				if c.inside(k, id) {
					remove = append(remove, k)
				}
			}
			for _, k := range remove {
				for _, v := range c[k].Versions {
					if _, err := tx.Exec(ctx, "INSERT INTO drive_cleanup VALUES($1,$2) ON CONFLICT DO NOTHING", email, v.Object); err != nil {
						return err
					}
				}
				delete(c, k)
			}
			continue
		case "version":
			found := false
			for i, v := range f.Versions {
				if v.Object == cmd.Version {
					copy(f.Versions[1:i+1], f.Versions[:i])
					f.Versions[0] = v
					f.Size = v.Size
					found = true
					break
				}
			}
			if !found {
				return invalid
			}
		case "share":
			recipient := strings.ToLower(strings.TrimSpace(cmd.Email))
			addr, err := mail.ParseAddress(recipient)
			if err != nil || addr.Address != recipient || recipient == email || len(recipient) > 254 {
				return problem("Informe o e-mail de outra conta.")
			}
			_, err = tx.Exec(ctx, `INSERT INTO drive_grants(code,owner_email,item_id,recipient) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING`, identifier(), email, id, recipient)
			if err != nil {
				return err
			}
			continue
		case "revoke":
			if _, err := tx.Exec(ctx, "DELETE FROM drive_grants WHERE code=$1 AND owner_email=$2 AND item_id=$3", cmd.Code, email, id); err != nil {
				return err
			}
			continue
		default:
			return invalid
		}
		f.LastModified = time.Now().UTC()
	}
	return nil
}

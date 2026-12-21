package drive

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/minio/minio-go/v7"
	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	email = strings.ToLower(strings.TrimSpace(email))
	route := strings.Trim(strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api"), "/drive"), "/")
	if r.Method != "GET" && r.Method != "HEAD" && r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		web.Err(w, 403, "Origem inválida.")
		return
	}
	if err := dispatch(w, r, email, route); err != nil {
		var p problem
		if errors.As(err, &p) {
			web.Err(w, 400, p.Error())
			return
		}
		log.Printf("Drive: falha de armazenamento (%T)", err)
		web.Err(w, 503, "O armazenamento não respondeu. Tente novamente.")
	}
}

func dispatch(w http.ResponseWriter, r *http.Request, email, route string) error {
	ctx := r.Context()
	if route == "upload/start" && r.Method == http.MethodPost {
		return startUpload(w, r, email)
	}
	if strings.HasPrefix(route, "upload/part/") && r.Method == http.MethodPut {
		return uploadPart(w, r, email, strings.TrimPrefix(route, "upload/part/"))
	}
	if strings.HasPrefix(route, "upload/complete/") && r.Method == http.MethodPost {
		return completeUpload(w, r, email, strings.TrimPrefix(route, "upload/complete/"))
	}
	if strings.HasPrefix(route, "upload/session/") && r.Method == http.MethodDelete {
		return cancelUpload(w, r, email, strings.TrimPrefix(route, "upload/session/"))
	}
	upload := route == "upload" && r.Method == "POST"
	if upload {
		r.Body = http.MaxBytesReader(w, r.Body, QuotaFor(email)+(1<<20))
		if err := r.ParseMultipartForm(8 << 20); err != nil {
			return problem("Falha ao receber o arquivo. Verifique o tamanho e tente novamente.")
		}
		defer r.MultipartForm.RemoveAll()
	}
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if route == "archive" && r.Method == "GET" {
		return archive(w, r, tx, email)
	}
	if (r.Method == "GET" || r.Method == "HEAD") && (strings.HasPrefix(route, "download/") || strings.HasPrefix(route, "preview/")) {
		return serve(w, r, tx, email, route)
	}
	if r.Method == "GET" && (route == "" || route == "usage") {
		return list(w, ctx, tx, email, route == "usage")
	}
	c, err := load(ctx, tx, email, true)
	if err != nil {
		return err
	}
	var cmd command
	var added *item
	var object string
	switch {
	case upload:
		file, h, e := r.FormFile("file")
		if e != nil {
			return invalid
		}
		defer file.Close()
		added, object, err = put(ctx, c, email, r.FormValue("parent"), r.FormValue("replace"), h.Filename, file, h.Size, h.Header.Get("Content-Type"))
	case route == "action" && r.Method == "POST":
		typ, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
		if typ != "application/json" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 128<<10)).Decode(&cmd) != nil {
			return invalid
		}
		if cmd.Action == "copy" && len(cmd.IDs) == 1 {
			src := c[cmd.IDs[0]]
			if src == nil || !c.active(src.Key) || src.Folder {
				return invalid
			}
			obj, typ, n, e := Download(ctx, email, src.Versions[0].Object)
			if e != nil {
				return e
			}
			defer obj.Close()
			added, object, err = put(ctx, c, email, cmd.Parent, "", src.Name, obj, n, typ)
		} else {
			err = c.change(ctx, tx, email, cmd)
		}
	case r.Method == "DELETE" && strings.HasPrefix(route, "file/"):
		f := resolve(c, strings.TrimPrefix(route, "file/"))
		if f == nil {
			return invalid
		}
		err = c.change(ctx, tx, email, command{Action: "trash", IDs: []string{f.Key}})
	default:
		web.Err(w, 405, "Método não permitido.")
		return nil
	}
	if err != nil {
		return err
	}
	if err = save(ctx, tx, email, c); err != nil {
		if object != "" {
			_ = Delete(ctx, email, object)
		}
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	if cmd.Action == "purge" {
		cleanup(ctx, email)
	}
	if added != nil {
		web.JSON(w, 201, map[string]any{"file": added})
	} else {
		web.JSON(w, 200, map[string]bool{"ok": true})
	}
	return nil
}

// A failed S3 delete remains queued. Never re-import a pending deletion.
func cleanup(ctx context.Context, email string) {
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return
	}
	defer tx.Rollback(context.Background())
	rows, err := tx.Query(ctx, "SELECT object_key FROM drive_cleanup WHERE owner_email=$1 LIMIT 50 FOR UPDATE SKIP LOCKED", email)
	if err != nil {
		return
	}
	keys, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return
	}
	for _, key := range keys {
		if Delete(ctx, email, key) == nil {
			if _, err = tx.Exec(ctx, "DELETE FROM drive_cleanup WHERE owner_email=$1 AND object_key=$2", email, key); err != nil {
				return
			}
		}
	}
	_ = tx.Commit(ctx)
}

func list(w http.ResponseWriter, ctx context.Context, tx pgx.Tx, email string, usageOnly bool) error {
	c, err := load(ctx, tx, email, true)
	if err != nil {
		return err
	}
	rows, err := tx.Query(ctx, "SELECT object_key FROM drive_cleanup WHERE owner_email=$1", email)
	if err != nil {
		return err
	}
	pending, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return err
	}
	removed := map[string]bool{}
	for _, key := range pending {
		removed[key] = true
	}
	raw, err := ListFiles(ctx, email)
	if err != nil {
		return err
	}
	before := len(c)
	existing := []FileInfo{}
	for _, f := range raw {
		if !removed[f.Key] {
			existing = append(existing, f)
		}
	}
	c.importFiles(existing)
	if len(c) != before {
		if err = save(ctx, tx, email, c); err != nil {
			return err
		}
	}
	used := c.used()
	usage := map[string]int64{"used": used, "quota": QuotaFor(email), "free": max(0, QuotaFor(email)-used)}
	if usageOnly {
		if err = tx.Commit(ctx); err != nil {
			return err
		}
		web.JSON(w, 200, usage)
		return nil
	}
	rows, err = tx.Query(ctx, "SELECT item_id,code,recipient,accepted FROM drive_grants WHERE owner_email=$1 ORDER BY recipient", email)
	if err != nil {
		return err
	}
	for rows.Next() {
		var id string
		var g grant
		if err = rows.Scan(&id, &g.Code, &g.Email, &g.Accepted); err != nil {
			rows.Close()
			return err
		}
		if c[id] != nil {
			c[id].Grants = append(c[id].Grants, g)
		}
	}
	if err = rows.Err(); err != nil {
		return err
	}
	incoming, err := shared(ctx, tx, email)
	if err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	if len(pending) > 0 {
		cleanup(ctx, email)
	}
	all := make([]*item, 0, len(c)+len(incoming))
	for _, f := range c {
		all = append(all, f)
	}
	for _, f := range incoming {
		f.Versions = nil
		all = append(all, f)
	}
	web.JSON(w, 200, map[string]any{"files": all, "usage": usage})
	return nil
}

func put(ctx context.Context, c catalog, email, parent, replace, name string, reader io.Reader, size int64, typ string) (*item, string, error) {
	name = strings.TrimSpace(name)
	if !validName(name) || size < 0 {
		return nil, "", invalid
	}
	if !c.destination(parent) {
		return nil, "", invalid
	}
	var f *item
	if replace != "" {
		f = c[replace]
		if f == nil || f.Folder || !c.active(replace) || !strings.EqualFold(path.Ext(f.Name), path.Ext(name)) {
			return nil, "", problem("Escolha um arquivo com a mesma extensão da versão atual.")
		}
	}
	cl, err := client()
	if err != nil {
		return nil, "", err
	}
	bucket, err := EnsureBucket(ctx, email)
	if err != nil {
		return nil, "", err
	}
	raw, err := ListFiles(ctx, email)
	if err != nil {
		return nil, "", err
	}
	var used int64
	for _, o := range raw {
		used += o.Size
	}
	if max(used, c.used())+size > QuotaFor(email) {
		return nil, "", overQuota
	}
	key := "objects/" + identifier()
	if _, err = cl.PutObject(ctx, bucket, key, reader, size, minio.PutObjectOptions{ContentType: typ, NumThreads: 1, PartSize: 8 << 20}); err != nil {
		return nil, "", err
	}
	if f == nil {
		f = c.add(c.available(parent, name), parent, false)
	}
	f.push(revision{key, size, time.Now().UTC()})
	return f, key, nil
}

func resolve(c catalog, id string) *item {
	if c[id] != nil {
		return c[id]
	}
	for _, f := range c {
		if len(f.Versions) > 0 && f.Versions[0].Object == id {
			return f
		}
	}
	return nil
}

func serve(w http.ResponseWriter, r *http.Request, tx pgx.Tx, email, route string) error {
	ctx := r.Context()
	action, id, _ := strings.Cut(route, "/")
	c, err := load(ctx, tx, email, false)
	if err != nil {
		return err
	}
	f := resolve(c, id)
	if f == nil {
		c, err = shared(ctx, tx, email)
		if err != nil {
			return err
		}
		f = c[id]
	}
	if f == nil || f.Folder || !c.active(f.Key) || len(f.Versions) == 0 {
		web.Err(w, 404, "Arquivo indisponível.")
		return nil
	}
	owner := email
	if f.Owner != "" {
		owner = f.Owner
	}
	v := f.Versions[0]
	if key := r.URL.Query().Get("version"); key != "" {
		if f.Owner != "" {
			return invalid
		}
		for _, x := range f.Versions {
			if x.Object == key {
				v = x
				break
			}
		}
		if v.Object != key {
			return invalid
		}
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	obj, _, _, err := Download(ctx, owner, v.Object)
	if err != nil {
		web.Err(w, 404, "Arquivo indisponível.")
		return nil
	}
	defer obj.Close()
	disposition, typ := "attachment", "application/octet-stream"
	if action == "preview" {
		typ = previewTypes[strings.ToLower(path.Ext(f.Name))]
		if typ == "" {
			web.Err(w, 415, "Prévia indisponível.")
			return nil
		}
		disposition = "inline"
	}
	w.Header().Set("Content-Security-Policy", "default-src 'none'; sandbox; frame-ancestors 'self'")
	w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
	w.Header().Set("Content-Type", typ)
	w.Header().Set("Content-Disposition", mime.FormatMediaType(disposition, map[string]string{"filename": f.Name}))
	http.ServeContent(w, r, f.Name, time.Time{}, obj)
	return nil
}

var previewTypes = map[string]string{
	".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
	".pdf": "application/pdf", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg",
	".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".csv": "text/plain; charset=utf-8", ".json": "text/plain; charset=utf-8",
}

package drive

import (
	"context"
	"encoding/json"
	"errors"
	"mime"
	"net/http"
	"path"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/minio/minio-go/v7"
	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

const (
	uploadPartSize = int64(32 << 20)
	uploadPartMax  = 10000
	uploadLifetime = 24 * time.Hour
)

type startUploadRequest struct {
	Name        string `json:"name"`
	Parent      string `json:"parent"`
	Replace     string `json:"replace"`
	Size        int64  `json:"size"`
	ContentType string `json:"contentType"`
}

type uploadSession struct {
	ID          string
	Bucket      string
	ObjectKey   string
	UploadID    string
	Name        string
	Parent      string
	Replace     string
	Size        int64
	ContentType string
}

func startUpload(w http.ResponseWriter, r *http.Request, email string) error {
	r.Body = http.MaxBytesReader(w, r.Body, 32<<10)
	var req startUploadRequest
	if json.NewDecoder(r.Body).Decode(&req) != nil || req.Size <= 0 || req.Size > QuotaFor(email) || !validName(strings.TrimSpace(req.Name)) {
		return invalid
	}
	req.Name = strings.TrimSpace(req.Name)
	if req.ContentType == "" {
		req.ContentType = "application/octet-stream"
	} else if typ, _, err := mime.ParseMediaType(req.ContentType); err != nil {
		req.ContentType = "application/octet-stream"
	} else {
		req.ContentType = typ
	}

	ctx := r.Context()
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	c, err := load(ctx, tx, email, true)
	if err != nil {
		return err
	}
	if !c.destination(req.Parent) {
		return invalid
	}
	if req.Replace != "" {
		f := c[req.Replace]
		if f == nil || f.Folder || !c.active(f.Key) || len(f.Versions) == 0 || !strings.EqualFold(path.Ext(f.Name), path.Ext(req.Name)) {
			return problem("Escolha um arquivo com a mesma extensão da versão atual.")
		}
		req.Name = f.Name
	} else {
		req.Name = c.available(req.Parent, req.Name)
	}

	cl, err := client()
	if err != nil {
		return err
	}
	bucket, err := EnsureBucket(ctx, email)
	if err != nil {
		return err
	}
	files, err := ListFiles(ctx, email)
	if err != nil {
		return err
	}
	var used int64
	for _, f := range files {
		used += f.Size
	}
	var reserved int64
	if err = tx.QueryRow(ctx, `SELECT COALESCE(sum(size),0) FROM drive_uploads WHERE owner_email=$1 AND expires_at>now()`, email).Scan(&reserved); err != nil {
		return err
	}
	if max(used, c.used())+reserved+req.Size > QuotaFor(email) {
		return overQuota
	}

	objectKey := "objects/" + identifier()
	core := minio.Core{Client: cl}
	uploadID, err := core.NewMultipartUpload(ctx, bucket, objectKey, minio.PutObjectOptions{ContentType: req.ContentType})
	if err != nil {
		return err
	}
	id := identifier()
	_, err = tx.Exec(ctx, `INSERT INTO drive_uploads (id,owner_email,bucket_name,object_key,upload_id,file_name,parent_id,replace_id,content_type,size,expires_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, id, email, bucket, objectKey, uploadID, req.Name, req.Parent, req.Replace, req.ContentType, req.Size, time.Now().UTC().Add(uploadLifetime))
	if err != nil {
		_ = core.AbortMultipartUpload(context.Background(), bucket, objectKey, uploadID)
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		_ = core.AbortMultipartUpload(context.Background(), bucket, objectKey, uploadID)
		return err
	}
	web.JSON(w, http.StatusCreated, map[string]any{"id": id, "partSize": uploadPartSize, "parts": (req.Size + uploadPartSize - 1) / uploadPartSize})
	return nil
}

func uploadPart(w http.ResponseWriter, r *http.Request, email, id string) error {
	partNumber, err := strconv.Atoi(r.URL.Query().Get("number"))
	if err != nil || partNumber < 1 || partNumber > uploadPartMax || len(id) != 32 {
		return invalid
	}
	session, err := getUploadSession(r.Context(), email, id)
	if err != nil {
		return err
	}
	parts := int((session.Size + uploadPartSize - 1) / uploadPartSize)
	if partNumber > parts {
		return invalid
	}
	expected := uploadPartSize
	if partNumber == parts && session.Size%uploadPartSize != 0 {
		expected = session.Size % uploadPartSize
	}
	if r.ContentLength != expected {
		return problem("O bloco enviado tem tamanho inesperado. Tente novamente.")
	}
	r.Body = http.MaxBytesReader(w, r.Body, uploadPartSize)
	cl, err := client()
	if err != nil {
		return err
	}
	core := minio.Core{Client: cl}
	if _, err = core.PutObjectPart(r.Context(), session.Bucket, session.ObjectKey, session.UploadID, partNumber, r.Body, expected, minio.PutObjectPartOptions{}); err != nil {
		return err
	}
	web.JSON(w, http.StatusOK, map[string]bool{"ok": true})
	return nil
}

func completeUpload(w http.ResponseWriter, r *http.Request, email, id string) error {
	if len(id) != 32 {
		return invalid
	}
	ctx := r.Context()
	session, err := getUploadSession(ctx, email, id)
	if err != nil {
		return err
	}
	cl, err := client()
	if err != nil {
		return err
	}
	core := minio.Core{Client: cl}
	info, statErr := cl.StatObject(ctx, session.Bucket, session.ObjectKey, minio.StatObjectOptions{})
	if statErr != nil || info.Size != session.Size {
		parts, listErr := listUploadedParts(ctx, &core, session)
		if listErr != nil {
			return listErr
		}
		if err = validateUploadedParts(session.Size, parts); err != nil {
			return err
		}
		if _, err = core.CompleteMultipartUpload(ctx, session.Bucket, session.ObjectKey, session.UploadID, parts, minio.PutObjectOptions{ContentType: session.ContentType}); err != nil {
			return err
		}
	}

	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	c, err := load(ctx, tx, email, true)
	if err != nil {
		return err
	}
	if !c.destination(session.Parent) {
		_ = discardUpload(ctx, email, session)
		return invalid
	}
	files, err := ListFiles(ctx, email)
	if err != nil {
		return err
	}
	var used int64
	for _, f := range files {
		used += f.Size
	}
	var reserved int64
	if err = tx.QueryRow(ctx, `SELECT COALESCE(sum(size),0) FROM drive_uploads WHERE owner_email=$1 AND expires_at>now()`, email).Scan(&reserved); err != nil {
		return err
	}
	if reserved >= session.Size {
		reserved -= session.Size
	}
	if max(used, c.used())+reserved > QuotaFor(email) {
		_ = discardUpload(ctx, email, session)
		return overQuota
	}
	var added *item
	if session.Replace != "" {
		f := c[session.Replace]
		if f == nil || f.Folder || !c.active(f.Key) || len(f.Versions) == 0 || !strings.EqualFold(path.Ext(f.Name), path.Ext(session.Name)) {
			_ = discardUpload(ctx, email, session)
			return invalid
		}
		f.push(revision{Object: session.ObjectKey, Size: session.Size, Date: time.Now().UTC()})
		added = f
	} else {
		added = c.add(c.available(session.Parent, session.Name), session.Parent, false)
		added.push(revision{Object: session.ObjectKey, Size: session.Size, Date: time.Now().UTC()})
	}
	if err = save(ctx, tx, email, c); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, "DELETE FROM drive_uploads WHERE id=$1 AND owner_email=$2", id, email); err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	web.JSON(w, http.StatusCreated, map[string]any{"file": added})
	return nil
}

func discardUpload(ctx context.Context, email string, session uploadSession) error {
	if err := Delete(ctx, email, session.ObjectKey); err != nil {
		tx, beginErr := appstore.BeginApp(ctx)
		if beginErr == nil {
			defer tx.Rollback(context.Background())
			if _, beginErr = tx.Exec(ctx, `INSERT INTO drive_cleanup(owner_email,object_key) VALUES($1,$2) ON CONFLICT DO NOTHING`, email, session.ObjectKey); beginErr == nil {
				_ = tx.Commit(ctx)
			}
		}
		return err
	}
	cl, err := client()
	if err != nil {
		return err
	}
	core := minio.Core{Client: cl}
	_ = core.AbortMultipartUpload(ctx, session.Bucket, session.ObjectKey, session.UploadID)
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if _, err = tx.Exec(ctx, "DELETE FROM drive_uploads WHERE id=$1 AND owner_email=$2", session.ID, email); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func cancelUpload(w http.ResponseWriter, r *http.Request, email, id string) error {
	if len(id) != 32 {
		return invalid
	}
	session, err := getUploadSession(r.Context(), email, id)
	if errors.Is(err, pgx.ErrNoRows) {
		web.JSON(w, http.StatusOK, map[string]bool{"ok": true})
		return nil
	}
	if err != nil {
		return err
	}
	cl, err := client()
	if err != nil {
		return err
	}
	core := minio.Core{Client: cl}
	if err = core.AbortMultipartUpload(r.Context(), session.Bucket, session.ObjectKey, session.UploadID); err != nil {
		return err
	}
	tx, err := appstore.BeginApp(r.Context())
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if _, err = tx.Exec(r.Context(), "DELETE FROM drive_uploads WHERE id=$1 AND owner_email=$2", id, email); err != nil {
		return err
	}
	if err = tx.Commit(r.Context()); err != nil {
		return err
	}
	web.JSON(w, http.StatusOK, map[string]bool{"ok": true})
	return nil
}

func getUploadSession(ctx context.Context, email, id string) (uploadSession, error) {
	tx, err := appstore.BeginApp(ctx)
	if err != nil {
		return uploadSession{}, err
	}
	defer tx.Rollback(context.Background())
	var s uploadSession
	err = tx.QueryRow(ctx, `SELECT id,bucket_name,object_key,upload_id,file_name,parent_id,replace_id,size,content_type
		FROM drive_uploads WHERE id=$1 AND owner_email=$2 AND expires_at>now()`, id, email).
		Scan(&s.ID, &s.Bucket, &s.ObjectKey, &s.UploadID, &s.Name, &s.Parent, &s.Replace, &s.Size, &s.ContentType)
	return s, err
}

func listUploadedParts(ctx context.Context, core *minio.Core, s uploadSession) ([]minio.CompletePart, error) {
	var complete []minio.CompletePart
	marker := 0
	for {
		listed, err := core.ListObjectParts(ctx, s.Bucket, s.ObjectKey, s.UploadID, marker, 1000)
		if err != nil {
			return nil, err
		}
		for _, p := range listed.ObjectParts {
			complete = append(complete, minio.CompletePart{PartNumber: p.PartNumber, ETag: p.ETag})
		}
		if !listed.IsTruncated {
			break
		}
		if listed.NextPartNumberMarker <= marker {
			return nil, problem("Não foi possível validar os blocos enviados.")
		}
		marker = listed.NextPartNumberMarker
	}
	return complete, nil
}

func validateUploadedParts(size int64, parts []minio.CompletePart) error {
	want := int((size + uploadPartSize - 1) / uploadPartSize)
	if len(parts) != want || want > uploadPartMax {
		return problem("O envio está incompleto. Reenvie os blocos que faltam.")
	}
	var total int64
	for i, p := range parts {
		if p.PartNumber != i+1 || p.ETag == "" {
			return problem("O envio está incompleto. Reenvie os blocos que faltam.")
		}
		partSize := uploadPartSize
		if i == want-1 && size%uploadPartSize != 0 {
			partSize = size % uploadPartSize
		}
		total += partSize
	}
	if total != size {
		return problem("O tamanho enviado não corresponde ao arquivo selecionado.")
	}
	return nil
}

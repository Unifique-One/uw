// Package s3 proxies a customer's temporary S3 session to the configured ECS endpoint.
package s3

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"unifique-api/apps/auth"
	"unifique-api/internal/web"
)

const ttl = 30 * time.Minute
const maxUpload = 5 << 30

type session struct {
	client   *minio.Client
	endpoint string
	expires  time.Time
}

var sessions = struct {
	sync.Mutex
	m map[string]session
}{m: map[string]session{}}

func endpoint() (string, error) {
	raw := "https://s3.unifique.cloud"
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || u.Path != "" {
		return "", errors.New("endpoint S3 inválido")
	}
	return u.Host, nil
}
func identity(r *http.Request) (string, bool) {
	id, _, ok := auth.Identity(r)
	return id, ok && id != ""
}
func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	id, ok := identity(r)
	if !ok {
		web.Err(w, 401, "Entre novamente para iniciar uma sessão segura.")
		return
	}
	if r.Method != "GET" && r.Method != "POST" && r.Method != "DELETE" {
		web.Err(w, 405, "Método inválido.")
		return
	}
	if r.Method != "GET" && r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		web.Err(w, 403, "Origem inválida.")
		return
	}
	path := strings.Trim(strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api"), "/s3"), "/")
	switch {
	case path == "session" && r.Method == "POST":
		connect(w, r, id)
	case path == "session" && r.Method == "GET":
		sessionInfo(w, id)
	case path == "session" && r.Method == "DELETE":
		disconnect(w, id)
	case path == "buckets" && r.Method == "GET":
		buckets(w, r, id)
	case path == "objects" && r.Method == "GET":
		objects(w, r, id)
	case path == "objects/upload" && r.Method == "POST":
		upload(w, r, id)
	case path == "objects/download" && (r.Method == "GET" || r.Method == "HEAD"):
		download(w, r, id, r.URL.Query().Get("key"))
	default:
		web.Err(w, 404, "Operação indisponível.")
	}
}
func connect(w http.ResponseWriter, r *http.Request, id string) {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	var q struct {
		AccessKey string `json:"accessKey"`
		SecretKey string `json:"secretKey"`
	}
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if d.Decode(&q) != nil || strings.TrimSpace(q.AccessKey) != q.AccessKey || q.AccessKey == "" || q.SecretKey == "" || len(q.AccessKey) > 256 || len(q.SecretKey) > 512 {
		web.Err(w, 400, "Informe as credenciais S3 válidas.")
		return
	}
	host, err := endpoint()
	if err != nil {
		web.Err(w, 503, "Endpoint S3 não configurado.")
		return
	}
	c, err := minio.New(host, &minio.Options{Creds: credentials.NewStaticV4(q.AccessKey, q.SecretKey, ""), Secure: true, Region: "us-east-1"})
	q.SecretKey = ""
	if err != nil {
		web.Err(w, 400, "Não foi possível validar as credenciais S3.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 12*time.Second)
	defer cancel()
	_, err = c.ListBuckets(ctx)
	if err != nil {
		web.Err(w, 403, "O serviço recusou a validação ou a listagem. Confirme as permissões da chave.")
		return
	}
	sessions.Lock()
	sessions.m[id] = session{client: c, endpoint: "https://" + host, expires: time.Now().Add(ttl)}
	sessions.Unlock()
	web.JSON(w, 200, map[string]any{"connected": true, "endpoint": "https://" + host, "expiresAt": time.Now().Add(ttl)})
}
func get(id string) (session, bool) {
	sessions.Lock()
	defer sessions.Unlock()
	s, ok := sessions.m[id]
	if ok && time.Now().After(s.expires) {
		delete(sessions.m, id)
		ok = false
	}
	return s, ok
}
func sessionInfo(w http.ResponseWriter, id string) {
	s, ok := get(id)
	web.JSON(w, 200, map[string]any{"connected": ok, "endpoint": func() string {
		if ok {
			return s.endpoint
		}
		return ""
	}()})
}
func disconnect(w http.ResponseWriter, id string) {
	sessions.Lock()
	delete(sessions.m, id)
	sessions.Unlock()
	web.JSON(w, 200, map[string]bool{"connected": false})
}
func buckets(w http.ResponseWriter, r *http.Request, id string) {
	s, ok := get(id)
	if !ok {
		web.Err(w, 409, "Conecte suas credenciais S3.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()
	list, err := s.client.ListBuckets(ctx)
	if err != nil {
		web.Err(w, 403, "Não foi possível listar os buckets autorizados.")
		return
	}
	sort.Slice(list, func(i, j int) bool { return list[i].Name < list[j].Name })
	out := make([]map[string]string, 0, len(list))
	for _, b := range list {
		out = append(out, map[string]string{"name": b.Name, "createdAt": b.CreationDate.UTC().Format(time.RFC3339)})
	}
	web.JSON(w, 200, map[string]any{"buckets": out})
}
func objects(w http.ResponseWriter, r *http.Request, id string) {
	s, ok := get(id)
	if !ok {
		web.Err(w, 409, "Conecte suas credenciais S3.")
		return
	}
	bucket, prefix := r.URL.Query().Get("bucket"), r.URL.Query().Get("prefix")
	after := r.URL.Query().Get("after")
	if !validBucket(bucket) || len(prefix) > 1024 || len(after) > 2048 || after != "" && !strings.HasPrefix(after, prefix) {
		web.Err(w, 400, "Bucket, prefixo ou cursor inválido.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 20*time.Second)
	defer cancel()
	ch := s.client.ListObjects(ctx, bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: false, StartAfter: after, MaxKeys: 101})
	items := []map[string]any{}
	next := ""
	for o := range ch {
		if o.Err != nil {
			web.Err(w, 403, "Não foi possível listar os objetos autorizados.")
			return
		}
		if len(items) == 100 {
			next = o.Key
			break
		}
		items = append(items, map[string]any{"key": o.Key, "size": o.Size, "modified": o.LastModified.UTC(), "folder": strings.HasSuffix(o.Key, "/"), "contentType": o.ContentType})
	}
	web.JSON(w, 200, map[string]any{"objects": items, "next": next})
}
func validBucket(b string) bool {
	return len(b) > 0 && len(b) <= 255 && !strings.ContainsAny(b, "/\\\x00")
}
func upload(w http.ResponseWriter, r *http.Request, id string) {
	s, ok := get(id)
	if !ok {
		web.Err(w, 409, "Conecte suas credenciais S3.")
		return
	}
	bucket, key := r.URL.Query().Get("bucket"), r.URL.Query().Get("key")
	if !validBucket(bucket) || key == "" || len(key) > 2048 || strings.ContainsRune(key, 0) {
		web.Err(w, 400, "Bucket ou chave inválida.")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxUpload)
	ctx, cancel := context.WithTimeout(r.Context(), 30*time.Minute)
	defer cancel()
	n, err := s.client.PutObject(ctx, bucket, key, r.Body, -1, minio.PutObjectOptions{ContentType: r.Header.Get("Content-Type")})
	if err != nil {
		web.Err(w, 400, "O upload falhou. Verifique as permissões e tente novamente.")
		return
	}
	web.JSON(w, 201, map[string]any{"key": key, "size": n.Size})
}
func download(w http.ResponseWriter, r *http.Request, id, key string) {
	s, ok := get(id)
	if !ok {
		web.Err(w, 409, "Conecte suas credenciais S3.")
		return
	}
	bucket := r.URL.Query().Get("bucket")
	if !validBucket(bucket) || key == "" || len(key) > 2048 {
		web.Err(w, 400, "Bucket ou chave inválida.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 30*time.Minute)
	defer cancel()
	obj, err := s.client.GetObject(ctx, bucket, key, minio.GetObjectOptions{})
	if err != nil {
		web.Err(w, 404, "Objeto indisponível.")
		return
	}
	defer obj.Close()
	st, err := obj.Stat()
	if err != nil {
		web.Err(w, 404, "Objeto indisponível.")
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Length", fmt.Sprint(st.Size))
	w.Header().Set("Content-Disposition", "attachment")
	_, _ = io.Copy(w, obj)
}

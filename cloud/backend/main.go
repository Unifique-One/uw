package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

type item map[string]any

type store struct {
	mu        sync.Mutex
	Wallets   []item `json:"wallets"`
	Projects  []item `json:"projects"`
	VMs       []item `json:"vms"`
	VPCs      []item `json:"vpcs"`
	Networks  []item `json:"networks"`
	LBs       []item `json:"lbs"`
	DNSZones  []item `json:"dnsZones"`
	DNSRecords []item `json:"dnsRecords"`
	Buckets   []item `json:"buckets"`
	Activities []item `json:"activities"`
}

var st = store{
	Wallets:  []item{},
	Projects: []item{},
	VMs:      []item{},
	VPCs:     []item{},
	Networks: []item{},
	LBs:      []item{},
	DNSZones: []item{},
	DNSRecords: []item{},
	Buckets:  []item{},
	Activities: []item{},
}

func env(k, d string) string { if v := os.Getenv(k); v != "" { return v }; return d }

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" { origin = "*" }
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Tenant-ID")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		if r.Method == http.MethodOptions { w.WriteHeader(204); return }
		next.ServeHTTP(w, r)
	})
}

func jsonWrite(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func readJSON(r *http.Request) item {
	var in item
	_ = json.NewDecoder(r.Body).Decode(&in)
	if in == nil { in = item{} }
	return in
}

func authProxy(w http.ResponseWriter, r *http.Request, path string) {
	base := strings.TrimRight(env("AUTHENTIK_URL", "http://10.10.90.30:9000"), "/")
	token := env("AUTHENTIK_TOKEN", "")
	if token == "" { jsonWrite(w, 500, map[string]string{"error":"AUTHENTIK_TOKEN not configured"}); return }
	target := base + path
	var body io.Reader
	if r.Body != nil { b, _ := io.ReadAll(r.Body); if len(b) > 0 { body = bytes.NewReader(b) } }
	req, err := http.NewRequest(r.Method, target, body)
	if err != nil { jsonWrite(w, 500, map[string]string{"error":err.Error()}); return }
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Accept", "application/json")
	if r.Header.Get("Content-Type") != "" { req.Header.Set("Content-Type", r.Header.Get("Content-Type")) } else { req.Header.Set("Content-Type", "application/json") }
	resp, err := http.DefaultClient.Do(req)
	if err != nil { jsonWrite(w, 502, map[string]string{"error":err.Error()}); return }
	defer resp.Body.Close()
	for _, h := range []string{"Content-Type"} { if v := resp.Header.Get(h); v != "" { w.Header().Set(h, v) } }
	w.WriteHeader(resp.StatusCode)
	_, _ = io.Copy(w, resp.Body)
}

func listCreate(get *[]item, w http.ResponseWriter, r *http.Request, prefix string) {
	st.mu.Lock(); defer st.mu.Unlock()
	switch r.Method {
	case http.MethodGet:
		jsonWrite(w, 200, map[string]any{"items": *get})
	case http.MethodPost:
		in := readJSON(r)
		if in["id"] == nil || in["id"] == "" { in["id"] = fmt.Sprintf("%s-%d", prefix, time.Now().UnixNano()) }
		in["createdAt"] = time.Now().Format(time.RFC3339)
		*get = append(*get, in)
		jsonWrite(w, 201, in)
	default:
		jsonWrite(w, 405, map[string]string{"error":"method not allowed"})
	}
}

func deleteByID(list *[]item, id string) bool {
	for i, v := range *list {
		if fmt.Sprint(v["id"]) == id { *list = append((*list)[:i], (*list)[i+1:]...); return true }
	}
	return false
}

func main() {
	mux := http.NewServeMux()
	handlerHealth := func(w http.ResponseWriter, r *http.Request) {
		jsonWrite(w, 200, map[string]any{"ok": true, "service": "unifique-backend", "time": time.Now().Format(time.RFC3339)})
	}
	mux.HandleFunc("/health", handlerHealth)
	mux.HandleFunc("/api/health", handlerHealth)

	// IAM via Authentik (backend proxy)
	mux.HandleFunc("/api/iam/users", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			in := readJSON(r)
			name, _ := in["name"].(string)
			email, _ := in["email"].(string)
			username := email
			if username == "" { username = name }
			payload := map[string]any{"username": username, "name": name, "email": email, "is_active": true, "groups": []any{}, "path": "users"}
			b, _ := json.Marshal(payload)
			base := strings.TrimRight(env("AUTHENTIK_URL", "http://10.10.90.30:9000"), "/")
			req, _ := http.NewRequest(http.MethodPost, base+"/api/v3/core/users/", bytes.NewReader(b))
			req.Header.Set("Authorization", "Bearer "+env("AUTHENTIK_TOKEN", ""))
			req.Header.Set("Content-Type", "application/json")
			resp, err := http.DefaultClient.Do(req)
			if err != nil { jsonWrite(w, 502, map[string]string{"error": err.Error()}); return }
			defer resp.Body.Close()
			w.Header().Set("Content-Type", "application/json"); w.WriteHeader(resp.StatusCode); _, _ = io.Copy(w, resp.Body); return
		}
		authProxy(w, r, "/api/v3/core/users/")
	})
	mux.HandleFunc("/api/iam/users/", func(w http.ResponseWriter, r *http.Request) { id := strings.TrimPrefix(r.URL.Path, "/api/iam/users/"); authProxy(w, r, "/api/v3/core/users/"+id) })
	mux.HandleFunc("/api/iam/groups", func(w http.ResponseWriter, r *http.Request) { authProxy(w, r, "/api/v3/core/groups/") })
	mux.HandleFunc("/api/iam/groups/", func(w http.ResponseWriter, r *http.Request) { id := strings.TrimPrefix(r.URL.Path, "/api/iam/groups/"); authProxy(w, r, "/api/v3/core/groups/"+id) })
	mux.HandleFunc("/api/iam/roles", func(w http.ResponseWriter, r *http.Request) { authProxy(w, r, "/api/v3/rbac/roles/") })
	mux.HandleFunc("/api/iam/roles/", func(w http.ResponseWriter, r *http.Request) { id := strings.TrimPrefix(r.URL.Path, "/api/iam/roles/"); authProxy(w, r, "/api/v3/rbac/roles/"+id) })

	// Generic resources (real state, no seeded mock data)
	mux.HandleFunc("/api/wallets", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.Wallets, w, r, "wal") })
	mux.HandleFunc("/api/projects", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.Projects, w, r, "prj") })
	mux.HandleFunc("/api/projects/", func(w http.ResponseWriter, r *http.Request) {
		id := strings.TrimPrefix(r.URL.Path, "/api/projects/")
		st.mu.Lock(); defer st.mu.Unlock()
		if r.Method == http.MethodDelete { if deleteByID(&st.Projects, id) { jsonWrite(w, 200, map[string]any{"ok":true}); return }; jsonWrite(w,404,map[string]string{"error":"not found"}); return }
		for _, p := range st.Projects { if fmt.Sprint(p["id"]) == id { jsonWrite(w,200,p); return } }
		jsonWrite(w,404,map[string]string{"error":"not found"})
	})
	mux.HandleFunc("/api/compute/vms", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.VMs, w, r, "vm") })
	mux.HandleFunc("/api/network/vpcs", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.VPCs, w, r, "vpc") })
	mux.HandleFunc("/api/network/networks", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.Networks, w, r, "net") })
	mux.HandleFunc("/api/network/lbs", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.LBs, w, r, "lb") })
	mux.HandleFunc("/api/dns/zones", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.DNSZones, w, r, "zone") })
	mux.HandleFunc("/api/dns/records", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.DNSRecords, w, r, "rec") })
	mux.HandleFunc("/api/storage/buckets", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.Buckets, w, r, "bucket") })
	mux.HandleFunc("/api/activities", func(w http.ResponseWriter, r *http.Request) { listCreate(&st.Activities, w, r, "act") })
	mux.HandleFunc("/api/finops/summary", func(w http.ResponseWriter, r *http.Request) {
		st.mu.Lock(); defer st.mu.Unlock()
		jsonWrite(w, 200, map[string]any{"currency":"BRL","total":0,"breakdown":[]any{}, "note":"cobrança por uso"})
	})
	mux.HandleFunc("/api/finops/usage", func(w http.ResponseWriter, r *http.Request) {
		jsonWrite(w, 200, map[string]any{"items": []any{}, "total": 0, "currency":"BRL"})
	})
	mux.HandleFunc("/api/limits", func(w http.ResponseWriter, r *http.Request) {
		jsonWrite(w, 200, map[string]any{"items": []any{}})
	})
	mux.HandleFunc("/api/infra/zones", func(w http.ResponseWriter, r *http.Request) {
		jsonWrite(w, 200, map[string]any{"items": []any{}})
	})

	mux.HandleFunc("/api/serverless/functions", func(w http.ResponseWriter, r *http.Request) { jsonWrite(w, 200, map[string]any{"items": []any{}}) })
	mux.HandleFunc("/api/projects/model", func(w http.ResponseWriter, r *http.Request) { jsonWrite(w, 200, map[string]any{"mode":"project","domainRequired":false,"billing":"resource_based"}) })

	addr := env("LISTEN", ":8080")
	log.Println("unifique-backend listening on", addr)
	log.Fatal(http.ListenAndServe(addr, cors(mux)))
}

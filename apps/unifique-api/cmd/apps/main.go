package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"runtime"
	"time"

	"unifique-api/apps/admin"
	"unifique-api/apps/auth"
	"unifique-api/apps/calendar"
	"unifique-api/apps/chat"
	"unifique-api/apps/contacts"
	"unifique-api/apps/docs"
	"unifique-api/apps/drive"
	"unifique-api/apps/integrations"
	"unifique-api/apps/mail"
	"unifique-api/apps/meet"
	"unifique-api/apps/notes"
	"unifique-api/apps/profile"
	"unifique-api/apps/s3"
	"unifique-api/apps/tasks"
	"unifique-api/internal/appstore"
	"unifique-api/internal/telemetry"
)

func main() {
	port := "8080"
	if p := os.Getenv("PORT"); p != "" {
		port = p
	}

	fmt.Printf("========================================\n")
	fmt.Printf("🚀 Unifique API Server Starting...\n")
	fmt.Printf("Port: %s\n", port)
	fmt.Printf("Go Version: %s\n", runtime.Version())
	fmt.Printf("PID: %d\n", os.Getpid())
	fmt.Printf("========================================\n\n")

	// Store de planos (postgres) - necessário para o freemium (plano pago).
	auth.InitStore()
	// Store dos apps de produtividade e contatos no postgres.
	appstore.Init(os.Getenv("DATABASE_URL"))
	// UW Drive: storage S3 (bucket próprio de 5 GB por conta).
	drive.InitS3()
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	if err := drive.InitCatalog(ctx); err != nil {
		log.Fatal("Falha ao iniciar o catálogo do Drive: ", err)
	}
	cancel()
	gateway := integrations.New()
	for _, path := range []string{"/integrations", "/ai/chat", "/automate/session"} {
		http.Handle(path, gateway)
		http.Handle("/api"+path, gateway)
	}

	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = fmt.Fprint(w, `{"status":"ok","service":"unifique-api","version":"0.3.1"}`)
	})

	http.HandleFunc("/mail", mail.Handler)
	http.HandleFunc("/mail/", mail.Handler)
	http.HandleFunc("/api/mail", mail.Handler)
	http.HandleFunc("/api/mail/", mail.Handler)
	http.HandleFunc("/calendar", calendar.InfoHandler)
	http.HandleFunc("/calendar/", calendar.InfoHandler)
	http.HandleFunc("/api/calendar", calendar.InfoHandler)
	http.HandleFunc("/api/calendar/", calendar.InfoHandler)
	http.HandleFunc("/calendar/events", calendar.Handler)
	http.HandleFunc("/calendar/events/", calendar.Handler)
	http.HandleFunc("/api/calendar/events", calendar.Handler)
	http.HandleFunc("/api/calendar/events/", calendar.Handler)
	http.HandleFunc("/api/contacts", contacts.Handler)
	http.HandleFunc("/api/contacts/", contacts.Handler)
	// The ingress strips /api before forwarding requests to the backend.
	http.HandleFunc("/contacts", contacts.Handler)
	http.HandleFunc("/contacts/", contacts.Handler)
	http.HandleFunc("/api/drive", drive.Handler)
	http.HandleFunc("/api/drive/", drive.Handler)
	http.HandleFunc("/api/s3", s3.Handler)
	http.HandleFunc("/api/s3/", s3.Handler)
	http.HandleFunc("/s3", s3.Handler)
	http.HandleFunc("/s3/", s3.Handler)
	http.HandleFunc("/drive", drive.Handler)
	http.HandleFunc("/drive/", drive.Handler)
	// UW Chat: DMs em tempo real (SSE). Rotas nas duas formas (strip /api).
	http.HandleFunc("/api/chat", chat.Handler)
	http.HandleFunc("/api/chat/", chat.Handler)
	http.HandleFunc("/chat", chat.Handler)
	http.HandleFunc("/chat/", chat.Handler)
	http.HandleFunc("/api/meet", meet.Handler)
	http.HandleFunc("/api/meet/", meet.Handler)
	http.HandleFunc("/meet/token", meet.TokenHandler)
	http.HandleFunc("/api/meet/token", meet.TokenHandler)
	// Salas do Meet com acesso por e-mail (dono + convidados). O Traefik remove
	// o prefixo /api, então as rotas existem nas duas formas (mesmo padrão do
	// /meet/token). São mais específicas que /api/meet/ e têm precedência.
	http.HandleFunc("/api/meet/rooms", meet.RoomsHandler)
	http.HandleFunc("/api/meet/rooms/", meet.RoomsHandler)
	http.HandleFunc("/meet/rooms", meet.RoomsHandler)
	http.HandleFunc("/meet/rooms/", meet.RoomsHandler)
	http.HandleFunc("/api/tasks", tasks.Handler)
	http.HandleFunc("/api/tasks/", tasks.Handler)
	http.HandleFunc("/api/admin", admin.Handler)
	http.HandleFunc("/api/admin/", admin.Handler)

	// Apps de produtividade (postgres, escopados por usuário logado).
	http.HandleFunc("/notes", notes.Handler)
	http.HandleFunc("/notes/", notes.Handler)
	http.HandleFunc("/api/notes", notes.Handler)
	http.HandleFunc("/api/notes/", notes.Handler)
	http.HandleFunc("/profile", profile.Handler)
	http.HandleFunc("/profile/", profile.Handler)
	http.HandleFunc("/api/profile", profile.Handler)
	http.HandleFunc("/api/profile/", profile.Handler)
	http.HandleFunc("/docs", docs.Handler)
	http.HandleFunc("/docs/", docs.Handler)
	http.HandleFunc("/api/docs", docs.Handler)
	http.HandleFunc("/api/docs/", docs.Handler)

	// Autenticação real via Keycloak (IAM interno). O middleware strip-api do
	// Traefik remove o prefixo /api, então as rotas existem nas duas formas
	// (mesmo padrão do /meet/token). O cliente nunca fala com o Keycloak.
	http.HandleFunc("/auth/signup", auth.SignupHandler)
	http.HandleFunc("/auth/login", auth.LoginHandler)
	http.HandleFunc("/auth/me", auth.MeHandler)
	http.HandleFunc("/auth/logout", auth.LogoutHandler)
	http.HandleFunc("/api/auth/signup", auth.SignupHandler)
	http.HandleFunc("/api/auth/login", auth.LoginHandler)
	http.HandleFunc("/api/auth/me", auth.MeHandler)
	http.HandleFunc("/api/auth/logout", auth.LogoutHandler)
	// Legado: /signup e /api/signup agora usam o Keycloak.
	http.HandleFunc("/signup", auth.SignupHandler)
	http.HandleFunc("/api/signup", auth.SignupHandler)

	log.Printf("Servidor ouvindo na porta %s", port)
	log.Fatal(http.ListenAndServe(":"+port, telemetry.Wrap(http.DefaultServeMux)))
}

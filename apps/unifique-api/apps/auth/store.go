package auth

import (
	"context"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Persistência do plano/organização em postgres (banco "workspace").
// O Keycloak 26.8 não grava atributos customizados de usuário, então os
// dados de negócio (plano, org, subdomínio) ficam aqui - banco compartilhado
// que também habilita o HA do backend.

var dbPool *pgxpool.Pool

// InitStore conecta ao postgres (DATABASE_URL) e garante a tabela.
// Sem DATABASE_URL, o store fica desativado (plano cai para "gratuito").
func InitStore() {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		log.Printf("auth: DATABASE_URL ausente; plano não será persistido")
		return
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		log.Printf("auth: DATABASE_URL inválida: %v", err)
		return
	}
	cfg.MaxConns = 5
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		log.Printf("auth: falha ao criar pool postgres: %v", err)
		return
	}
	if err := pool.Ping(ctx); err != nil {
		log.Printf("auth: ping postgres falhou: %v", err)
		return
	}
	const ddl = `CREATE TABLE IF NOT EXISTS workspace_users (
		email      TEXT PRIMARY KEY,
		plan       TEXT NOT NULL DEFAULT 'gratuito',
		org        TEXT NOT NULL DEFAULT '',
		subdomain  TEXT NOT NULL DEFAULT '',
		created_at TIMESTAMPTZ NOT NULL DEFAULT now()
	)`
	if _, err := pool.Exec(ctx, ddl); err != nil {
		log.Printf("auth: falha ao criar tabela workspace_users: %v", err)
		return
	}
	dbPool = pool
	log.Printf("auth: store de planos pronto (postgres)")
}

// storePlan grava (UPSERT) o plano/org/subdomínio do usuário.
func storePlan(email, plan, org, subdomain string) {
	if dbPool == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	const q = `INSERT INTO workspace_users (email, plan, org, subdomain)
	           VALUES ($1, $2, $3, $4)
	           ON CONFLICT (email) DO UPDATE
	           SET plan = EXCLUDED.plan, org = EXCLUDED.org, subdomain = EXCLUDED.subdomain`
	if _, err := dbPool.Exec(ctx, q, email, plan, org, subdomain); err != nil {
		log.Printf("auth: storePlan falhou para %s: %v", email, err)
	}
}

// getStoredPlan lê o plano persistido do usuário.
func getStoredPlan(email string) (string, bool) {
	if dbPool == nil {
		return "", false
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	var plan string
	err := dbPool.QueryRow(ctx, `SELECT plan FROM workspace_users WHERE email = $1`, email).Scan(&plan)
	if err != nil {
		return "", false
	}
	return plan, true
}

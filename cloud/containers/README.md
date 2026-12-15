# Containers — Unifique Cloud

Definições de todos os containers que compõem o `cloud.unifique.cloud`.

## Topologia

```
                Internet
                   │
        VCD Edge (187.85.177.19)  ← NAT/DNAT (CHAT-HTTPS/HTTP-8080 → .195 / APP-RHEL → .10)
                   │
        VM .10 (10.124.200.10)  ← nginx host (127.0.0.1:9443 TLS /80 → 9443)
                   │  rede podman: unifique-net (10.10.90.0/24)
   ┌───────────────┼─────────────────────────────┐
   │               │                             │
 Console x3     Backend x3        Authentik x3 + worker
 10.10.90.10    10.10.90.60       10.10.90.30/31/32/.33
 10.10.90.11    10.10.90.61       ├─ postgres 10.10.90.40
 10.10.90.12    10.10.90.62       └─ redis    10.10.90.41
   │               │               (+ redis backend 10.10.90.70/71)
   └───────────────┴── Admin Console x3 (10.10.90.20/.21/.22) ──┘
   Stalwart Mail: 10.10.90.50 (portas 25/143/465/587/993/4190 no host)
```

## Imagens

| Container | Imagem | Build |
|---|---|---|
| `unifique-console` | `localhost/unifique-console:latest` | `cloud/console/Podmanfile` |
| `unifique-backend` | `localhost/unifique-backend:latest` | `cloud/backend/Dockerfile` |
| Authentik | `ghcr.io/goauthentik/server:2024.10` | upstream |
| PostgreSQL | `docker.io/library/postgres:16-alpine` | upstream |
| Redis | `docker.io/library/redis:7-alpine` | upstream |
| Stalwart | `docker.io/stalwartlabs/stalwart:latest` | upstream |

## Build

```bash
# Console (Nuxt 3 — build estático, nginx SPA)
podman build -t unifique-console:latest ../console   # usa console/Podmanfile

# Backend (Go, binário estático)
podman build -t unifique-backend:latest ../backend   # usa backend/Dockerfile
```

## Executar (podman run, como em produção)

```bash
podman network create unifique-net --subnet 10.10.90.0/24 --gateway 10.10.90.1 || true

# Console (repetir com .11, .12)
podman run -d --name unifique-cloud-01 --network unifique-net --ip 10.10.90.10 \
  localhost/unifique-console:latest

# Admin Console (mesmo bundle; proxy seleciona via server_name)
podman run -d --name unifique-admin-01 --network unifique-net --ip 10.10.90.20 \
  localhost/unifique-console:latest

# Backend (repetir .61, .62; AUTHENTIK_TOKEN em .env)
podman run -d --name unifique-backend-01 --network unifique-net --ip 10.10.90.60 \
  -e LISTEN=:8080 -e AUTHENTIK_URL=http://10.10.90.30:9000 \
  -e AUTHENTIK_TOKEN=<token> unifique-backend:latest

# Redis (backend)
podman run -d --name unifique-redis-01 --network unifique-net --ip 10.10.90.70 redis:7-alpine

# Authentik (worker igual trocando o parâmetro)
podman run -d --name unifique-auth-01 --network unifique-net --ip 10.10.90.30 \
  -e AUTHENTIK_REDIS__HOST=10.10.90.41 \
  -e AUTHENTIK_POSTGRESQL__HOST=10.10.90.40 \
  -e AUTHENTIK_POSTGRESQL__USER=authentik -e AUTHENTIK_POSTGRESQL__NAME=authentik \
  -e AUTHENTIK_POSTGRESQL__PASSWORD=<senha> -e AUTHENTIK_SECRET_KEY=<senha> \
  -v /opt/unifique/data/authentik/media:/media:Z \
  -v /opt/unifique/data/authentik/custom-templates:/templates:Z \
  ghcr.io/goauthentik/server:2024.10 server
```

Ou via compose: `cp .env.example .env && $EDITOR .env && podman-compose up -d`.

## Portas

| Porta | Origem | Destino | Uso |
|---|---|---|---|
| 443 | Público (via edge NAT) | host nginx 127.0.0.1:9443 | console / auth / admin (TLS) |
| 80 | Público | host nginx → 301 https | redirect |
| 8080 | rede interna | backends | API (via `/api/backend/`) |
| 9000 | rede interna | Authentik | SSO/OIDC |
| 25/143/465/587/993/4190 | Público | stalwart-mail | SMTP/IMAP/Sieve |

**Nota:** os containers nunca expõem portas no host — tudo passa pelo nginx
(`nginx/unifique-cloud.conf`) ou, no caso do Stalwart, por mapeamento direto.

## Persistência (host)

| Caminho no host | Container | Uso |
|---|---|---|
| `/opt/unifique/data/authentik-db` | unifique-auth-db | Postgres do Authentik |
| `/opt/unifique/data/authentik-redis` | unifique-auth-redis | Redis do Authentik |
| `/opt/unifique/data/authentik/media` | auth-01/02/03, worker | mídia do Authentik |
| `/opt/unifique/data/authentik/custom-templates` | auth-01/02/03, worker | templates de e-mail |
| `/opt/unifique/data/authentik/certs` | auth-worker | certificados |
| volumes `stalwart-*` | stalwart-mail | configuração e dados de e-mail |

**Nunca** commitar `.env`, tokens ou senhas. Ver `.env.example`.

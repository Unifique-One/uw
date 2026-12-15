# Unifique Cloud — `cloud.unifique.cloud`

Documentação da arquitetura atual do **console Unifique Cloud**: frontend, backend,
identidade, containers, rede, edge/NAT e operações.

> Estado: **produção** (host `10.124.200.10`, rede interna `10.10.90.0/24`).
> Código-fonte completo neste diretório (`cloud/`).

---

## 1. Visão geral

| Item | Valor |
|---|---|
| URL pública | `https://cloud.unifique.cloud` |
| Admin | `https://cloud-adm.unifique.cloud` |
| IdP (SSO) | `https://cloud-auth.unifique.cloud` |
| Função | Console IaaS self-service (VMs, storage, redes, DNS, IAM, FinOps) |
| Frontend | Nuxt 3 + Vue 3 + TailwindCSS (SPA estática servida por nginx) |
| Backend | Go (binário estático, porta 8080) — API do console + proxy Authentik |
| Identidade | Authentik (OIDC/Flow) 2024.10 |
| Repo | `Unifique-One/uw` → `cloud/` |

Relação com o resto do Workspace: o cloud é um módulo do **Unifique Workspace**
(unificado com UW Mail/Meet). Veja `README.md` na raiz e `docs/`.

---

## 2. Arquitetura

```
                        Internet
                           │
            VCD Edge — vcd-tio.unifique.cloud (187.85.177.19)
            NAT/DNAT (VCD "RT-EGDE"):
              APP-RHEL-80   → 10.124.200.10:80
              APP-RHEL-443  → 10.124.200.10:443
              CHAT-*        → 10.124.200.195 (Meet/LiveKit)
                           │
        VM cloud-01 / .10 (10.124.200.10)
        nginx (host) — 127.0.0.1:9443 (TLS) e :80 (301→https)
                           │  rede podman: unifique-net (10.10.90.0/24, gw .1)
   ┌───────────┬─────────────┬───────────────┬────────────────────┐
   │ Console x3│ Backend x3  │ Authentik x3  │ Stalwart           │
   │ .10 .11   │ .60 .61     │ .30 .31 .32   │ .50 (SMTP/IMAP)    │
   │ .12       │ .62         │ + worker .33  │                    │
   │ :8080     │ :8080       │ :9000         │ 25/143/465/587/    │
   ├───────────┼─────────────┼───────────────┤ 993/4190           │
   │ Admin x3  │ Redis x2    │ Postgres .40  ├────────────────────┘
   │ .20 .21   │ .70 .71     │ Redis (auth)  │
   │ .22       │             │ .41           │
   └───────────┴─────────────┴───────────────┴────────────────────┘
```

### Fluxo de requisição (exemplo)

1. `GET https://cloud.unifique.cloud/` → VCD edge DNAT 443 → VM `.10:443` → nginx host → `127.0.0.1:9443`.
2. nginx vê `server_name cloud.unifique.cloud`:
   - `/api/v3/*`, `/application/*`, `/if/*`, `/flows/*`, `/auth/*`, `/-/`, `/media/`, `/static/{authentik,dist}/*`, `/ws/*` → **Authentik** (`unifique_auth` → 10.10.90.30/31/32:9000) — SSO/IdP sem expor o nome do serviço.
   - `/api/backend/*` → **backend Go** (`unifique_backend` → 10.10.90.60/61/62:8080, strip `/api/backend/` → `/api/`).
   - `/` → **console estático** (`unifique_console` → 10.10.90.10/11/12:8080).
   - `/.well-known/acme-challenge/` → webroot `/var/www/letsencrypt` (renovação Let's Encrypt).
3. TLS terminado no nginx do host (certificado Let's Encrypt, webroot).
4. `cloud-adm.unifique.cloud` → mesmo padrão, vhost admin → upstream `unifique_admin` → 10.10.90.20/21/22:8080 (mesmo bundle do console).
5. `stalw.art` / `mail.stalw.art` → `stalwart_mail` → 10.10.90.50:8080 (proxy reverso para o Stalwart).

---

## 3. Containers

Todos na rede podman **`unifique-net`** (bridge 10.10.90.0/24, gateway 10.10.90.1).
Nenhum container expõe porta no host, **exceto** `stalwart-mail` (SMTP/IMAP público).

| Container | Imagem | IP | Porta | Função |
|---|---|---|---|---|
| `unifique-cloud-01/02/03` | `localhost/unifique-console:latest` | 10.10.90.10–12 | 8080 | Console (nginx + SPA Nuxt) |
| `unifique-admin-01/02/03` | `localhost/unifique-console:latest` | 10.10.90.20–22 | 8080 | Admin console (mesmo bundle) |
| `unifique-backend-01/02/03` | `localhost/unifique-backend:latest` | 10.10.90.60–62 | 8080 | API Go + proxy Authentik |
| `unifique-redis-01/02` | `redis:7-alpine` | 10.10.90.70/71 | 6379 | Cache/backend |
| `unifique-auth-01/02/03` | `goauthentik/server:2024.10` | 10.10.90.30–32 | 9000 | Authentik (SSO/OIDC) |
| `unifique-auth-worker` | `goauthentik/server:2024.10` | 10.10.90.33 | — | Worker (tasks/flow) |
| `unifique-auth-db` | `postgres:16-alpine` | 10.10.90.40 | 5432 | DB do Authentik |
| `unifique-auth-redis` | `redis:7-alpine` | 10.10.90.41 | 6379 | Broker/cache Authentik |
| `stalwart-mail` | `stalwartlabs/stalwart:latest` | 10.10.90.50 | 25/143/465/587/993/4190 | E-mail (Stalwart) |

Definições completas (compose + `podman run` equivalente + `.env.example`) em
[`containers/`](./containers/README.md). Segredos reais **nunca** no Git —
ver `containers/.env.example`.

### Build

```bash
# Console (Nuxt 3 → estático via nginx:alpine)
podman build -t unifique-console:latest cloud/console

# Backend (Go 1.22, CGO off, scratch alpine)
podman build -t unifique-backend:latest cloud/backend
```

### Subir / atualizar

Ver `containers/README.md` (comandos `podman run` por serviço ou `podman-compose`).
Após build novo do console, recriar os 3 containers e o nginx não precisa de mudança
(estático). Para o backend: recriar `unifique-backend-01..03`.

---

## 4. Backend (API)

`cloud/backend/main.go` — servidor HTTP único, sem framework:

- `/healthz` — liveness
- `/api/backend/*` — API do console (projetos, VMs, VPCs, DNS, etc. — dados em
  memória/JSON de exemplo; integração real com CloudStack em andamento)
- `/api/session` — sessão do console
- `/api/v3/*` — proxy autenticado para o Authentik (`AUTHENTIK_URL` + `AUTHENTIK_TOKEN`)

Variáveis: `LISTEN`, `AUTHENTIK_URL`, `AUTHENTIK_TOKEN` (token do serviço — segredo).

**Limitação conhecida:** endpoints `compute/*` retornam `404` em produção — a
integração CloudStack real ainda não está ligada (tela mostra o erro no dashboard).

## 5. Frontend (console)

Nuxt 3 + Nuxt UI + Pinia + Tailwind. SPA estática (`nuxt generate`/`nuxi build` →
`.output/public`), servida por nginx dentro do container (`console/nginx.conf`,
`try_files … /index.html`).

Estrutura: `pages/` (rotas), `components/console/` (Sidebar, Header), `stores/`
(Pinia: auth, projects), `server/` (utilitários), `assets/`, `public/`.

Login em dois passos (e-mail → `/api/v3` flow Authentik → senha) — ver
`pages/login.vue` e `stores/auth.ts`. A sessão é validada contra
`/api/v3/core/users/me/`.

Build local: `npm ci && npm run build` (Node 18+/20+).

## 6. Rede & edge (VCD)

| Item | Valor |
|---|---|
| Edge VCD | `RT-EGDE` (`vcd-tio.unifique.cloud`), entidade `DENCK_ORG` |
| DNAT 80/443 | `187.85.177.19` → `10.124.200.10` (APP-RHEL-80/443) |
| DNAT 8080 | `187.85.177.19:8080` → `10.124.200.195:8080` (CHAT-8080 — LiveKit/Meet) |
| Firewall edge | `ALLOW-CHAT-8080/HTTP/HTTPS` → `10.124.200.195` |
| IP público | `187.85.177.19` |
| Proxy reverso | nginx no host `.10` (config: `nginx/unifique-cloud.conf`) |
| DNS | A records públicos **pendentes** (usar `/etc/hosts` → 127.0.0.1 em `.10` para acesso local) |

Certificado: Let's Encrypt emitido via webroot (`/var/www/letsencrypt`),
SAN: `cloud.unifique.cloud`, `cloud-auth.unifique.cloud`, `cloud-adm.unifique.cloud`.
Renovação automática: cron `0 */12 * * * /opt/unifique/scripts/renew-certs.sh`
(ver `scripts/renew-certs.sh`; logs em journal).

## 7. Operação

```bash
# Saúde
curl -s -o /dev/null -w '%{http_code}\n' https://cloud.unifique.cloud/health
curl -s https://cloud.unifique.cloud/api/backend/…   # atrás do vhost

# Logs
podman logs -f unifique-backend-01
podman logs -f unifique-cloud-01
nginx -T | less                       # config efetiva do host

# Certificado
certbot certificates
/opt/unifique/scripts/renew-certs.sh --force   # força renovação
```

### Regras de ouro

1. **Nunca** commitar `.env`, tokens ou senhas (ver `.gitignore` e `containers/.env.example`).
2. Containers **não** expõem portas no host — tudo via nginx (exceto Stalwart mail).
3. Mudanças no nginx do host: editar `/etc/nginx/conf.d/unifique-cloud.conf`,
   `nginx -t && nginx -s reload`, e commitar a cópia em `cloud/nginx/`.
4. Console/backend são **sem estado** — pode recriar a qualquer momento.
5. Dados persistentes ficam em `/opt/unifique/data/` (Authentik) — fazer backup.

## 8. Layout deste diretório

```
cloud/
├── CLOUD.md                 # este arquivo
├── README.md                # ponteiro/sumário
├── console/                 # código fonte do frontend (Nuxt 3) — do jeito que está
├── backend/                 # API Go (fonte + Dockerfile)
├── containers/              # podman-compose.yml + .env.example + README (podman run)
├── nginx/                   # unifique-cloud.conf (host nginx)
├── scripts/                 # renew-certs.sh, tenant-create.sh
└── docs/screenshots/        # telas do console (referenciadas no README raiz)
```

## 9. Pendências conhecidas

- [ ] DNS público (`cloud*.unifique.cloud` → 187.85.177.19) — hoje NXDOMAIN fora;
      acesso interno via `/etc/hosts`.
- [ ] `/api/backend/compute/*` retorna 404 (integração CloudStack pendente).
- [ ] Screenshots de `/compute/templates`, `/infra/hosts`, `/infra/zones` —
      páginas existem mas não estão ligadas na navegação lateral.
- [ ] `meet.unifique.cloud:8080` (LiveKit) — forwarding no edge VCD pendente de validação.
- [ ] `login` pós-reload cai em `/login` (sessão SPA não persiste na recarga —
      `/api/session` responde HTML do SPA em vez de JSON de sessão).

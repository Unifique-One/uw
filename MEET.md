# Unifique Meet — Videoconferência Segura

> Parte do **UW — Unifique Workspace**, suíte de aplicações internas da Unifique.

## Visão Geral

O **Unifique Meet** é a solução de videoconferência self-hosted da Unifique, acessível via `https://meet.unifique.cloud`. Construído sobre **LiveKit** (servidor WebRTC/SFU) e **Next.js** (frontend), permite reuniões criptografadas em salas dedicadas para equipes internas.

---

## Arquitetura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Navegador)                              │
│  https://meet.unifique.cloud                                             │
│  - Login: usuário@unifique.cloud                                         │
│  - Seleção de sala                                                       │
│  - WebRTC mídia (TURN/TLS 8443)                                          │
└──────────────┬───────────────────────────────────────────────────────────┘
               │ HTTPS WSS /rtc
               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    EDGE GATEWAY (VMware NSX)                             │
│  DNAT: 187.85.177.19:443 → 10.124.200.195:443                           │
│  DNAT: 187.85.177.19:8443 → 10.124.200.195:8443                          │
│  Firewall: Permitir TCP 443, 8443                                        │
└──────────────┬───────────────────────────────────────────────────────────┘
               │
    ┌──────────┴──────────┐
    ▼                     ▼
┌──────────┐      ┌──────────────┐
│  NGINX   │      │  LiveKit     │
│  (443)   │      │  TURN/TLS    │
│  HTTPS   │      │  (8443)      │
│  WSS /rtc│      │  ICE/TCP 7881│
└──────────┘      │  ICE/UDP 50k │
                  └──────────────┘
                           │
                           ▼
                    ┌──────────┐
                    │   Redis  │
                    │  (6379)  │
                    └──────────┘
```

---

## Componentes e Serviços

| Serviço | Tecnologia | Porta | Descrição |
|---------|-----------|-------|-----------|
| `nginx` | NGINX | 443 (HTTPS), 80 (HTTP) | Terminação SSL, proxy reverso, WebSocket `/rtc` |
| `unifique-meet` | Next.js 16.5.1 | 3000 | Frontend, login, geração de tokens LiveKit |
| `livekit-server` | LiveKit Server 1.14.0 | 7880, 7881, 8443 | SFR WebRTC, sinalização, TURN/TLS |
| `livekit-redis` | Redis | 6379 | Cache e sincronização entre nós LiveKit |

Todos os serviços são gerenciados via `systemd` e rodam em containers **Podman** (exceto o NGINX e Next.js que rodam diretamente na VM).

---

## Fluxo de Conexão

1. **Login**: Usuário acessa `https://meet.unifique.cloud`, insere credenciais `@unifique.cloud`.
2. **Autenticação**: Validação contra `users.json` (hash scrypt). Sessão criada.
3. **Seleção de sala**: Usuário escolhe uma das 5 salas (`PRIVADO`, `ANALISTAS`, `WAR ROOM`, `SUPORTE`, `REUNIÃO GERAL`).
4. **Token**: Frontend solicita JWT ao `/api/token` com identidade e grants de sala.
5. **Sinalização**: Conexão WebSocket WSS via `/rtc/v1` na porta 443.
6. **Mídia WebRTC**: ICE negotiation. Em firewalls restritos, fallback para **TURN/TLS na porta 8443**.
7. **Reunião**: Áudio, vídeo e dados estabelecidos via SFU LiveKit.

---

## Salas Disponíveis

| Sala | Descrição |
|------|-----------|
| `PRIVADO` | Reuniões da direção |
| `ANALISTAS` | Alinhamentos da equipe de análise |
| `WAR ROOM` | Operações críticas e incidentes |
| `SUPORTE` | Atendimento e suporte técnico |
| `REUNIÃO GERAL` | Encontros de toda a equipe |

---

## Configuração Técnica

### LiveKit Server (`/opt/livekit/config/livekit.yaml`)

```yaml
port: 7880

redis:
  address: localhost:6379

rtc:
  port_range_start: 50000
  port_range_end: 60000
  tcp_port: 7881
  use_external_ip: true
  advertise_internal_ip: true
  skip_external_ip_validation: true
  stun_servers:
    - stun.l.google.com:19302

turn:
  enabled: true
  udp_port: 0
  tls_port: 8443
  cert_file: /turn.crt
  key_file: /turn.key
  domain: meet.unifique.cloud
  relay_range_start: 51000
  relay_range_end: 52000
  per_user_relay_allocation_limit: 24
  per_allocation_permission_limit: 32
  ttl_seconds: 300
  allow_restricted_peer_cidrs:
    - 10.0.0.0/8

logging:
  level: debug
```

### NGINX (`/etc/nginx/conf.d/meet.unifique.cloud.conf`)

- HTTPS na porta 443 com certificado Let's Encrypt
- Redirecionamento HTTP 80 → HTTPS 443 (301)
- Bloqueio `444` para qualquer outro host em HTTPS
- Proxy WebSocket `/rtc` para LiveKit (7880)
- HSTS e headers de segurança

### Frontend Next.js

- URL pública do LiveKit: `wss://meet.unifique.cloud`
- SDK: `@livekit/client@2.26.3`
- Timeout de conexão: 30 segundos
- Apenas domínio `@unifique.cloud` permitido

---

## Certificados (Let's Encrypt)

| Item | Caminho | Detalhes |
|------|---------|----------|
| Certificado HTTPS | `/etc/letsencrypt/live/meet.unifique.cloud/fullchain.pem` | Let's Encrypt, CN=meet.unifique.cloud |
| Chave privada HTTPS | `/etc/letsencrypt/live/meet.unifique.cloud/privkey.pem` | |
| Certificado TURN/TLS | `/opt/livekit/config/turn.crt` | Cópia do fullchain.pem |
| Chave privada TURN/TLS | `/opt/livekit/config/turn.key` | Cópia da privkey.pem |
| Validade | 14/12/2026 a 14/03/2027 | 90 dias |

O TXT `_acme-challenge.meet.unifique.cloud` foi publicado na Cloudflare para validação DNS-01.

---

## Credenciais

### Usuários cadastrados (`/opt/unifique/meet/config/users.json`)

| Nome | Usuário | Perfil |
|------|---------|--------|
| Administrador Unifique | `admin@unifique.cloud` | Administrador |
| Ranlens Denck | `ranlens.denck@unifique.cloud` | Usuário |

> As senhas são armazenadas como hash scrypt. A regra de acesso é: apenas e-mails `@unifique.cloud`.

### Chaves LiveKit

- **API Key**: `livekit_ccbe04ee5c2ed38d4c4344da`
- **API Secret**: Configurada no `.env.local`
- **TURN Username**: `livekit_turn`
- **TURN Password**: Configurada no `credentials.env`

---

## Portas e Firewall

### Firewalld (local)

```
80/tcp   (HTTP - redirecionamento)
443/tcp  (HTTPS + WebSocket /rtc)
7880/tcp (LiveKit API)
7881/tcp (ICE/TCP)
8443/tcp (TURN/TLS)
3478/udp (TURN/UDP - não usado externamente)
50000-60000/udp (ICE/UDP - não usado externamente)
```

### Edge Gateway (VMware NSX) — Regras necessárias

| Regra | Tipo | IP Externo | IP Interno | Porta | Destino |
|-------|------|------------|------------|-------|---------|
| `UNIFIQUE-443` | DNAT | 187.85.177.19 | 10.124.200.195 | 443 | 10.124.200.195:443 |
| `UNIFIQUE-8443` | DNAT | 187.85.177.19 | 10.124.200.195 | 8443 | 10.124.200.195:8443 |
| `ALLOW_443` | Firewall | Qualquer | 10.124.200.195 | TCP 443 | Permitir |
| `ALLOW-8443` | Firewall | Qualquer | 10.124.200.195 | TCP 8443 | Permitir |

---

## DNS Público

```
meet.unifique.cloud  →  A  →  187.85.177.19
```

Resolvido por: 1.1.1.1, 8.8.8.8, 9.9.9.9

> **Nota:** O domínio é AD-only internamente. O registro A público existe apenas para acesso externo.

---

## Teste de Conectividade

### Do servidor

```bash
# HTTPS
curl -sk --resolve meet.unifique.cloud:443:127.0.0.1 https://meet.unifique.cloud/

# TURN/TLS 8443
echo | openssl s_client -connect 127.0.0.1:8443 -servername meet.unifique.cloud -CAfile /etc/pki/tls/certs/ca-bundle.crt

# Porta 8443 aberta
nc -vz -w 5 127.0.0.1 8443
```

### De cliente externo

```bash
# Conectividade
Test-NetConnection meet.unifique.cloud -Port 443
Test-NetConnection meet.unifique.cloud -Port 8443

# Acesso ao site
https://meet.unifique.cloud
```

---

## Troubleshooting

### Erro: `could not establish pc connection`

**Causa:** Cliente não consegue estabelecer WebRTC (mídia). Geralmente por firewall corporativo bloqueando UDP.

**Solução:** Usar TURN/TLS na porta 8443 (TCP criptografado, parece HTTPS para firewalls).

**Verificar:**
1. DNS `meet.unifique.cloud` resolvendo para `187.85.177.19`
2. Porta 8443 alcançável externamente: `nc -vz meet.unifique.cloud 8443`
3. Logs do LiveKit: `podman logs livekit-server`

### Erro: `Tempo limite ao conectar`

Verificar se o servidor está respondendo na porta 443 e se o login/token retornam 200.

### Logs úteis

```bash
# LiveKit
podman logs --tail 100 livekit-server

# NGINX
tail -50 /var/log/nginx/meet.unifique.cloud.error.log

# Frontend
systemctl status unifique-meet
journalctl -u unifique-meet -n 50
```

---

## Screenshot da Tela

![Tela do Unifique Meet](./screenshot.png)

> Adicione um screenshot da tela de login/reunião do meet nesta pasta como `screenshot.png`.

A tela mostra:
- Sidebar com as 5 salas disponíveis
- Cards de sala com ícones e descrições
- Botão "Entrar na reunião"
- Área de videoconferência com controles de áudio/vídeo

---

## Manutenção

### Renovar certificado Let's Encrypt

```bash
/opt/unifique/scripts/renew_le_dns.sh
```

### Reiniciar serviços

```bash
systemctl restart nginx unifique-meet livekit-server livekit-redis
```

### Logs em tempo real

```bash
podman logs -f livekit-server
tail -f /var/log/nginx/meet.unifique.cloud.access.log
```

---

## Segurança

- HTTPS obrigatório com HSTS
- Apenas domínio `@unifique.cloud` permitido
- Senhas com hash scrypt (arquivo `users.json`, permissão 600)
- TURN/TLS na 8443 com certificado válido
- ICE/UDP direto bloqueado externamente (apenas TURN/TLS)
- Cabeçalhos de segurança (X-Frame-Options, CSP, etc.)

---

## Contato

Equipe de Infraestrutura Unifique — Datacenter

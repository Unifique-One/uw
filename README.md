# Unifique Workspace

<img src="assets/branding/unifique-workspace.svg" alt="Unifique Workspace Logo" width="120" style="height:auto;">

**Uma plataforma corporativa integrada construída sobre a arquitetura Stalwart First, com comunicação em tempo real via LiveKit, frontend próprio Next.js/TypeScript e ecossistema de serviços nativos.**

> **Aviso importante:** O Unifique Workspace **NÃO** utiliza Nextcloud. Todas as referências ao Nextcloud foram removidas e a arquitetura está fundamentada em Stalwart como backend único de e-mail, arquivos e colaboração.

---

## Ícone e Branding
- **Ícone oficial:** `assets/branding/unifique-workspace.svg`
- **Paleta de cores obrigatória:**
  - Índigo: `#1C1085`
  - Ciano: `#08CFE8`
  - Azul: `#06A9EC`
  - Amarelo: `#FFDB00`
- Padrão visual consistente em todos os módulos.

---

## Arquitetura Central

A plataforma é construída sobre dois motores principais:

1. **LiveKit** - Motor de comunicacao em tempo real (video, audio, mensageria).
2. **Stalwart** - Motor de email, armazenamento de arquivos e colabocracao corporativa.

### Repositórios de referência
- [Stalwart](https://github.com/stalwartlabs/stalwart)
- [LiveKit](https://github.com/livekit/livekit)
- [Keycloak](https://github.com/keycloak/keycloak)
- [Collabora Online](https://github.com/CollaboraOnline/online)
- [Synapse (Matrix)](https://github.com/element-hq/synapse)

### Documentação obrigatória
- [Stalwart Docs](https://stalw.art/docs/)
- [LiveKit Docs](https://docs.livekit.io/)

---

## Módulos Disponíveis

| Módulo | Descrição | Status |
|--------|-----------|--------|
| **UW Mail** | Cliente de e-mail corporativo com caixa de entrada, enviados, rascunhos, arquivado, spam, lixeira, conversas agrupadas, pesquisa, filtros, anexos, assinaturas, identidades de envio, respostas automáticas e regras Sieve. | Em desenvolvimento |
| **UW Cloud** | Console IaaS self-service (VMs, storage S3, rede/VPC, DNS, IAM, FinOps) — **em produção** em `https://cloud.unifique.cloud`. Código, containers e arquitetura em [`cloud/`](./cloud). | **Em produção** |
| **UW Calendar** | Visualizações diária/semanal/mensal, eventos recorrentes, convites, disponibilidade participantes, calendários compartilhados, salas e recursos, lembretes, integração com Unifique Meet. | Planejado |
| **UW Contacts** | Contatos pessoais e compartilhados, grupos, pesquisa, import/export vCard, integração com UW Mail e UW Calendar. | Planejado |
| **UW Drive** | Backend oficial de arquivos usando Stalwart com JMAP File Storage (preferencial) e WebDAV (alternativo). Gerenciador próprio com upload/download, movimentação/renomeação, pesquisa, compartilhamento, permissões e quotas. | Planejado |
| **UW Docs** | Edição colaborativa via Collabora Online integrado através do serviço `uw-wopi` (Go). Endpoints WOPI: CheckFileInfo, GetFile, PutFile, Lock, Unlock, RefreshLock. | Planejado |
| **UW Meet** | Integração LiveKit para videoconferências, associando eventos do Stalwart a reuniões com identificadores seguros. | Planejado |

---

## Unifique Cloud (`cloud.unifique.cloud`)

O **Unifique Cloud** é o console IaaS self-service da Unifique: provisionamento de VMs, Object Storage (S3), redes/VPC, DNS, IAM e visão FinOps — rodando em produção sobre a rede interna (`10.10.90.0/24`) atrás do nginx do host e publicado via edge VCD (`187.85.177.19`).

- **Documentação completa:** [`cloud/CLOUD.md`](./cloud/CLOUD.md)
- **Código:** frontend em `cloud/console/` (Nuxt 3) · API em `cloud/backend/` (Go)
- **Containers:** `cloud/containers/` (podman-compose + instruções)
- **Login:** e-mail corporativo + senha via Authentik (SSO — `cloud-auth.unifique.cloud`)

### Telas

| | | |
|---|---|---|
| ![Login](cloud/docs/screenshots/login.png) | ![Cadastro](cloud/docs/screenshots/signup.png) | ![Projetos](cloud/docs/screenshots/projects.png) |
| Login | Criar conta | Meus projetos |
| ![Dashboard](cloud/docs/screenshots/dashboard.png) | ![Instâncias](cloud/docs/screenshots/compute-instances.png) | ![Storage S3](cloud/docs/screenshots/storage-buckets.png) |
| Dashboard | Instâncias VM | Object Storage (Buckets) |
| ![Volumes](cloud/docs/screenshots/storage-volumes.png) | ![VPC](cloud/docs/screenshots/network-vpc.png) | ![Firewall](cloud/docs/screenshots/network-firewall.png) |
| Volumes & Snapshots | VPC & Subnets | Firewall |
| ![Load Balancers](cloud/docs/screenshots/network-loadbalancers.png) | ![DNS](cloud/docs/screenshots/dns-zones.png) | ![Serverless](cloud/docs/screenshots/serverless-functions.png) |
| Load Balancers | Zonas DNS | Funções Serverless |
| ![FinOps Overview](cloud/docs/screenshots/finops-overview.png) | ![FinOps Usage](cloud/docs/screenshots/finops-usage.png) | ![Limites](cloud/docs/screenshots/limits.png) |
| FinOps — Visão de Custos | FinOps — Detalhe de Uso | Limites de consumo |
| ![IAM Usuários](cloud/docs/screenshots/iam-users.png) | ![IAM Roles](cloud/docs/screenshots/iam-roles.png) | ![IAM Contas](cloud/docs/screenshots/iam-accounts.png) |
| IAM — Usuários | IAM — Roles & Permissões | IAM — Contas & Domínios |
| ![Atividades](cloud/docs/screenshots/activities.png) | ![Conta](cloud/docs/screenshots/settings-account.png) | |
| Atividades | Configurações da conta | |

> Nota: alguns endpoints da API (`/api/backend/compute/*`) ainda retornam 404 em produção — a integração CloudStack está em andamento (ver `cloud/CLOUD.md` → Pendências).

---

## Filosofia de Desenvolvimento

- **Stalwart First:** Utilizar exclusivamente as capacidades da edição Community do Stalwart antes de introduzir qualquer serviço complementar.
- **Sem Nextcloud:** Todas as funcionalidades antes possíveis com Nextcloud foram migradas para Stalwart (e-mail, arquivos, calendar, contacts).
- **SDK Próprio em Go:** Desenvolvimento de `uw-jmap-sdk` para comunicação com Stalwart (descoberta de sessão, capabilities, autenticação, batching, paginação, upload/download blobs, retry com exponential backoff).
- **Identidade Centralizada:** Keycloak como provedor OIDC para autenticação em todos os componentes (Stalwart, LiveKit, serviços externos).
- **Frontend Próprio:** Aplicação Next.js/TypeScript entirely desenvolvida para o Unifique Workspace, com identidade visual consistente.

---

## Stack de Infraestrutura (K3s)

- **K3s** - Distribution leve do Kubernetes
- **containerd** - Runtime de containers
- **PostgreSQL** - Banco de dados relacional
- **Ceph RGW** - ou outro armazenamento S3 compatível aprovado
- **Valkey** - Fork do Redis para filas e caching
- **NATS JetStream** - Messaging e streaming
- **Traefik** - Reverse proxy e balanceador de carga
- **cert-manager** - Gestão automática de certificados TLS
- **Keycloak** - Provedor de identidade OIDC
- **OpenTelemetry** - Instrumentação de traces e metrics
- **Zabbix** - Monitoramento de infraestrutura
- **Grafana** - Dashboards de métricas
- **Loki** - Agregação de logs
- **Helm** - Package manager para K8s
- **Argo CD** - Continuous delivery para K8s
- **Terraform** - Infraestrutura como código
- **Ansible** - Automação de configuração

> **Validar compatibilidade** dos backends de armazenamento com a versão escolhida do Stalwart.
> **Não executar múltiplas réplicas do Stalwart** sem validar os requisitos oficiais de clustering e licenciamento.

---

## Execução - Passo a Passo

1. Analisar o repositório local `/opt/uw`
2. Ler `docs/projeto.md` para direcionamento arquitetural
3. Inicializar arquitetura Stalwart First (LiveKit + Stalwart)
4. Remover todas as dependências e referências arquiteturais ao Nextcloud
5. Documentar as capacidades reais do Stalwart (Community vs Enterprise)
6. Criar a estrutura do `UW JMAP SDK` (Go)
7. Preparar ambiente Stalwart isolado para desenvolvimento
8. Implementar autenticação e conexão JMAP
9. **UW Mail** - primeira integração funcional com Stalwart
10. Integrar UW Calendar e Unifique Meet
11. Implementar UW Contacts
12. Implementar UW Drive
13. Desenvolver prova de conceito WOPI com Collabora (serviço `uw-wopi` em Go)
14. Preparar Helm Charts e documentação K3s
15. Executar testes e documentar resultados

---

## Workflow Recomendado

- Trabalhe incrementalmente, modulo por modulo.
- Não modifique serviços de produção durante o desenvolvimento.
- Não invente funcionalidades concluídas - utilize ao máximo as capacidades nativas do Stalwart.
- Objetivo: construir uma plataforma corporativa real, integrada ao LiveKit com frontend próprio Unifique Workspace.

---

## Getting Started (Próximos passos)

```bash
# 1. Auditar repo existente
cd /opt/uw
# 2. Remover referências Nextcloud (scripts próprios)
# 3. Inicializar stack K3s
k3s server --disable=traefik # ou configurar conforme necessidade
# 4. Deploy Stalwart (exemplo via helm)
helm repo add stalwartlabs https://charts.stalwartlabs.com
helm install stalwart stalwartlabs/stalwart
# 5. Deploy Keycloak
helm install keycloak oci/keycloak
# 6. Clone/desenvolver uw-jmap-sdk
go mod init uw-jmap-sdk
# 7. Desenvolver módulos UW Mail, Calendar, Contacts, Drive, Docs
```

---

## Contribuindo

Por favor, siga o roadmap em `docs/ROADMAP.md` e observe as diretrizes de:

- Paleta de cores consistente
- Padrão visual unificado
- Remoção total de Nextcloud
- Uso de capacidades documentadas do Stalwart
- Testes incrementais e documentação de resultados

Todos os contributions devem ser feitos através de Pull Requests contra a branch `main`.

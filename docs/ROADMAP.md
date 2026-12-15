# Unifique Workspace - Roadmap

## Visão Geral
Plataforma corporativa integrada construindo sobre **Stalwart First Architecture** com LiveKit para comunicação em tempo real, frontend próprio Next.js/TypeScript e ecossistema de serviços nativos.

---

## Phase 1: Fundação & Infraestrutura
| ID | Entregável | Status | Dependências |
|----|------------|--------|--------------|
| 1.1 | Auditar repositório local `/opt/uw` e remover todas as referências Nextcloud | ❌ Pendente | Acesso ao repo |
| 1.2 | Configurar stack K3s base: containerd, PostgreSQL, Valkey, NATS JetStream, Traefik, cert-manager | ❌ Pendente | K3s instalado |
| 1.3 | Instalar e configurar Stalwart (edition Community) como backend de e-mail/arquivos | ❌ Pendente | Docker/K8s |
| 1.4 | Integrar Keycloak como provedor OIDC (validar issuer, audience, scopes) | ❌ Pendente | Stalwart, LiveKit |
| 1.5 | Preservar VM `UNIFIQUE-MEET` com Podman e configurar rede | ❌ Pendente | Podman |

---

## Phase 2: SDK JMAP Go
| ID | Entregável | Status | Dependências |
|----|------------|--------|--------------|
| 2.1 | Criar repositório `uw-jmap-sdk` em Go | ❌ Pendente | Go 1.21+ |
| 2.2 | Implementar descoberta de sessão JMAC e capabilities dinâmicas | ❌ Pendente | SDK próprio |
| 2.3 | Autenticação segura, gerenciamento de contas, HTTP com timeout, context cancellation | ❌ Pendente | - |
| 2.4 | Batching de chamadas JMAP, paginação, upload/download blobs | ❌ Pendente | - |
| 2.5 | Sincronização incremental, push notifications, retry com exponential backoff | ❌ Pendente | - |
| 2.6 | Testes unitários e de integração contra Stalwart local | ❌ Pendente | Stalwart running |

---

## Phase 3: Módulos Funcionais
### 3.1 UW Mail
- [ ] Cliente corporativo próprio com identidade visual Unifique
- [ ] Caixa de entrada, enviados, rascunhos, arquivado, spam, lixeira
- [ ] Conversas agrupadas, pesquisa, filtros, anexos
- [ ] Assinaturas, identidades de envio, respostas automáticas, regras Sieve
- [ ] Integração com contatos e calendário Stalwart

### 3.2 UW Calendar
- [ ] Utilizar Stalwart como backend
- [ ] Visualizações diária, semanal, mensal
- [ ] Eventos recorrentes, convites, disponibilidade participantes
- [ ] Calendários compartilhados, salas e recursos
- [ ] Lembretes, integração Unifique Meet (sem expor credenciais LiveKit)

### 3.3 UW Contacts
- [ ] Utilizar Stalwart como backend
- [ ] Contatos pessoais e compartilhados, grupos
- [ ] Pesquisa, import/export vCard
- [ ] Integração com UW Mail e UW Calendar

### 3.4 UW Drive
- [ ] Stalwart como backend oficial de arquivos
- [ ] JMAP File Storage como protocolo preferencial, WebDAV alternativa
- [ ] Gerenciador próprio: upload/download, movimentação/renomeação, pesquisa, compartilhamento
- [ ] Permissões, quotas, visualização de arquivos
- [ ] **Não acessar diretamente o bucket interno do Stalwart**

### 3.5 UW Docs
- [ ] Collabora Online via serviço `uw-wopi` em Go
- [ ] Endpoints WOPI: CheckFileInfo, GetFile, PutFile, Lock, Unlock, RefreshLock
- [ ] Validar bloqueio, concorrência, versionamento, gravação
- [ ] Proteção contra sobrescrita concorrente e perda de dados
- [ ] Tokens WOPI com validade limitada e escopo restrito

---

## Phase 4: Integração & Experiência do Usuário
| ID | Entregável | Status |
|----|------------|--------|
| 4.1 | Integrar UW Calendar + Unifique Meet (associação segura de eventos) | ❌ Pendente |
| 4.2 | Desenvolver frontend completo Next.js/TypeScript com paleta de cores (Índigo #1C1085, Ciano #08CFE8, Azul #06A9EC, Amarelo #FFDB00) | ❌ Pendente |
| 4.3 | Implementar autenticação SSO via Keycloak em todos os módulos | ❌ Pendente |
| 4.4 | Desenvolver serviço de meeting/unificado meet integrando LiveKit + Stalwart | ❌ Pendente |

---

## Phase 5: Deploy, Observabilidade & Operações
| ID | Entregável | Status |
|----|------------|--------|
| 5.1 | Criar Helm Charts para deployment K3s de todos os serviços | ❌ Pendente |
| 5.2 | Configurar Argo CD para gestão contínua de aplicações | ❌ Pendente |
| 5.3 | Implementar OpenTelemetry em todos os services (traces, metrics) | ❌ Pendente |
| 5.4 | Integrar Zabbix + Grafana + Loki para monitoring e log aggregation | ❌ Pendente |
| 5.5 | Validar compatibilidade backends de storage (Ceph RGW, S3) com Stalwart | ❌ Pendente |
| 5.6 | Executar testes de carga e documentar resultados | ❌ Pendente |

---

## Phase 6: Branding & Launch
| ID | Entregável | Status |
|----|------------|--------|
| 6.1 | Aplicar paleta de cores consistente em todos os módulos UI | ❌ Pendente |
| 6.2 | Manter padrão visual unificado (tipografia, espaçamento, cores) | ❌ Pendente |
| 6.3 | Preservar e difundir arquivo `unifique-workspace.svg` | ❌ Pendente |
| 6.4 | Gerar documentação de usuário final e guias de operação | ❌ Pendente |
| 6.5 | Release da versão 1.0 da plataforma Unifique Workspace | ❌ Pendente |
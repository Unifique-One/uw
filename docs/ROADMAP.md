# Unifique Workspace - Roadmap

## Visão Geral
Plataforma corporativa integrada construindo sobre **Stalwart First Architecture** com LiveKit para comunicação em tempo real, frontend próprio Next.js/TypeScript e ecossistema de serviços nativos.

---

## Aplicações e tecnologias principais (stack oficial)

| Aplicação | Engine principal | Finalidade | Status |
|---|---|---|---|
| UW Mail | Stalwart + Bulwark | E-mail corporativo | pendente |
| UW Meet | LiveKit | Videoconferências | **em produção** |
| UW Chat | Matrix Synapse | Mensagens corporativas | pendente |
| UW Calendar | Stalwart | Calendários e eventos | pendente |
| UW Contacts | Stalwart | Agenda de contatos | pendente |
| UW Drive | OpenCloud | Armazenamento de arquivos | pendente |
| UW Docs | Collabora Online | Documentos de texto | pendente |
| UW Sheets | Collabora Online | Planilhas | pendente |
| UW Slides | Collabora Online | Apresentações | pendente |
| [UW Sign](#37-uw-sign) | Documenso | Assinaturas eletrônicas | Planejado |
| [UW Whiteboard](#38-uw-whiteboard) | Excalidraw + Excalidraw Room | Quadro colaborativo | Planejado |
| [UW Vault](#36-uw-vault) | Vaultwarden | Cofre privado por conta | Planejado |
| [UW Music](#310-uw-music) | Funkwhale | Música e podcasts | Planejado |
| [UW Tube](#311-uw-tube) | PeerTube | Vídeos e transmissões | Planejado |
| UW Search | OpenSearch | Busca unificada | pendente |
| [UW Notes](#312-uw-notes) | Tiptap + JSON ProseMirror | Anotações pessoais com histórico | Em evolução |
| UW Forms | Formbricks | Formulários e pesquisas | pendente |
| UW Bookings | Stalwart (nativo) ou Cal.com | Agendamento de serviços | pendente |
| UW Voice | Asterisk + LiveKit SIP | Telefonia corporativa | pendente |
| UW Tasks | Vikunja | Gerenciamento de tarefas | pendente |
| UW Projects | OpenProject | Gerenciamento de projetos | pendente |
| UW AI | Go + APIs de LLM | Assistente de inteligência artificial | pendente |
| UW Console | Go + Next.js | Administração do Workspace | **frontend no ar** |
| UW Auth | Keycloak | Identidade, SSO e MFA | **em produção** |

### Suíte: frontend x backend

| Aplicação | Frontend | Backend |
|---|---|---|
| UW Mail | Bulwark personalizado | Stalwart |
| UW Calendar | Next.js + FullCalendar | Stalwart |
| UW Contacts | Next.js + Tailwind CSS | Stalwart |
| UW Bookings | Next.js | Stalwart |

### Suíte de produtividade (OpenCloud + Collabora)

- **UW Drive**: OpenCloud (armazenamento de arquivos) com protocolo **WOPI**.
- **Collabora Online**: engine de edição colaborativa via WOPI.
  - UW Docs: DOCX / ODT
  - UW Sheets: XLSX / ODS
  - UW Slides: PPTX / ODP

### Decisões de arquitetura registradas

- **UW Bookings**: avaliar primeiro os recursos nativos do **Stalwart** antes de
  instalar o Cal.com - reduz a complexidade operacional.
- **UW Auth = Keycloak**: já em produção no cluster como IAM interno (controle
  e segurança das contas; nunca exposto ao cliente).
- **UW Meet = LiveKit**: já em produção (vídeo, sala flutuante, 30+ participantes,
  freemium com limite de 10 min no plano gratuito).
- **Freemium**: plano gratuito acessa UW Notes, UW Meet (10 min), UW Calendar e
  UW Docs; planos pagos liberam o workspace completo.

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

Candidato local v0.3.1. O correio interno usa o identificador do Keycloak para separar caixas no PostgreSQL. A entrega entre contas precisa de homologação com dois usuários, incluindo tentativas de leitura e alteração cruzadas. Sessões antigas sem identificador exigem novo login. A integração Stalwart e Bulwark, recebimento externo e SMTP continuam pendentes.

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

Candidato local v0.3.1. O catálogo PostgreSQL organiza o bucket próprio do Drive. Homologar upload sem sobrescrita, versões, busca, favoritos, lixeira, ZIP e convites de leitura com revogação antes da publicação.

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

### 3.6 UW Vault

[Referência técnica e critérios de homologação](uwvault.md) · [Observabilidade](observabilidade.md)

O serviço `unifique-uwvault` usará uma instalação centralizada do Vaultwarden no K3s. Cada conta terá um cofre privado, com criptografia e desbloqueio no cliente. A rota `/vault` já existe como interface inicial. A integração com o motor está pendente.

| Etapa | Entrega e critério de aceite |
|---|---|
| 3.6.1 Descoberta | Selecionar versões do Vaultwarden e dos clientes compatíveis. Validar licenças, AGPL-3.0, marcas, APIs de convite e suporte a SSO. Registrar as limitações antes da implantação. |
| 3.6.2 Infraestrutura | Avaliar o namespace `uw-vault`, o domínio `vault.unifique.cloud` e PostgreSQL com banco e usuário dedicados ao serviço. Validar TLS, WebSocket, volumes, anexos, configuração e chaves do servidor. Restringir a administração à rede autorizada. |
| 3.6.3 Provisionamento | Integrar eventos do UW Core por identificador imutável. Processar convites de forma assíncrona, idempotente e auditável. Testar ativação, suspensão, reativação, revogação, exportação e exclusão. O cliente inicializa o cofre. |
| 3.6.4 Experiência | Aplicar o design Unifique em `/vault`, com pt-BR, temas claro e escuro e navegação responsiva. Homologar busca local, pastas, gerador, notas seguras, importação, exportação e sincronização nos clientes selecionados. |
| 3.6.5 Segurança | Distinguir login no Workspace e desbloqueio do cofre. Preservar o fluxo nativo se o SSO for incompatível. Validar MFA, bloqueio automático, recuperação, WebAuthn e passkeys conforme suporte. Documentar retenção, dados offline e metadados acessíveis ao servidor. |
| 3.6.6 Empresas, opcional | Testar organizações, coleções, convites, permissões e revogação sem conceder aos administradores acesso ao cofre pessoal. Homologar múltiplas réplicas antes de escalar. |
| 3.6.7 Produção | Validar CI/CD, reversão, renovação de TLS, alertas Logz.io e restauração conjunta de banco, volumes, configurações e chaves. Avaliar Dell ECS S3 para backups criptografados. Definir RPO e RTO com base em testes. |

**Critérios obrigatórios de liberação**

- [ ] Com contas sintéticas A e B, comprovar isolamento de itens, anexos, sessões e APIs, inclusive após repetição do provisionamento.
- [ ] Confirmar que o servidor não recebe senhas mestras em texto simples e que banco, backups, logs e telemetria não expõem conteúdo descriptografado.
- [ ] Impedir leitura automática pelo UW AI, indexação de credenciais e uso dos cofres pessoais como fonte de segredos do UW Automate.
- [ ] Documentar recuperação da identidade e do cofre separadamente. Validar restauração, licenças, privacidade e autorização de produção.

### 3.7 UW Sign

[Referência técnica e critérios de homologação](uwsign.md) · [Observabilidade](observabilidade.md)

O UW Sign usará exclusivamente o Documenso. O serviço `unifique-uwsign` será centralizado no K3s, com um ambiente lógico privado por conta. A rota `/sign` já tem uma interface inicial. A integração com o Documenso e o envio de solicitações ainda estão pendentes.

| Etapa | Entrega e critério de aceite |
|---|---|
| 3.7.1 Descoberta | Registrar a versão ou o commit do Documenso avaliado. Comparar Community e Enterprise quanto a SSO, APIs, provisionamento, personalização e assinatura incorporada. Revisar AGPL-3.0, uso comercial, LGPD e requisitos jurídicos brasileiros por modalidade. |
| 3.7.2 Infraestrutura | Avaliar `uw-sign`, `sign.unifique.cloud` e PostgreSQL. Homologar Ingress, TLS, SMTP, armazenamento privado, certificado de teste, backups e alertas Logz.io. Validar o Dell ECS S3 antes de adotá-lo. |
| 3.7.3 Isolamento por conta | Vincular a identidade do Workspace a um identificador imutável. Provisionar por eventos e APIs oficiais, com repetição segura, permissões, cotas e auditoria. Testar suspensão, reativação, revogação e exclusão. |
| 3.7.4 Identidade visual | Integrar `/sign` ao design Unifique em pt-BR. Validar painel, editor, página do signatário, conclusão e e-mails em telas móveis e desktop, respeitando a licença da edição selecionada. |
| 3.7.5 Assinatura eletrônica | Preservar o PDF original. Configurar signatários, campos e ordem de assinatura. Registrar identificação, consentimento, assinatura, recusa, cancelamento e expiração. Disponibilizar o PDF final, a trilha de auditoria e o relatório de conclusão. |
| 3.7.6 Assinatura digital | Avaliar PAdES, integridade do PDF, cadeia de certificação, revogação e rotação de chaves. Distinguir o selo da plataforma do certificado pessoal do signatário. ICP-Brasil e carimbo de tempo RFC 3161 permanecem como expansões futuras. |
| 3.7.7 Empresas | Homologar organizações, equipes, modelos compartilhados, permissões, APIs e alta disponibilidade conforme a edição licenciada. Verificar assinaturas de webhooks e impedir o reprocessamento de eventos repetidos. |
| 3.7.8 Produção | Exigir homologação jurídica, comercial e de segurança. Validar carga autorizada, reversão de versão, recuperação de desastres, procedimentos operacionais e atualizações de segurança. |

**Critérios obrigatórios de liberação**

- [ ] Usar somente contas, PDFs e certificados de homologação. Comprovar que A e B não acessam documentos, modelos, evidências, objetos, sessões ou APIs uma da outra.
- [ ] Testar links expirados e revogados, troca de identificadores e falhas de entrega. Confirmar que documentos, tokens, credenciais e chaves privadas ficam fora da telemetria.
- [ ] Validar múltiplas assinaturas e detectar alterações posteriores. Diferenciar o relatório de conclusão do certificado digital. Só oferecer assinatura qualificada após comprovação técnica e jurídica.
- [ ] Restaurar banco, documentos e evidências de forma consistente. Revalidar a integridade e as assinaturas após a restauração.

---

### 3.8 UW Whiteboard

[Especificação e critérios de homologação](whiteboard.md) · [Observabilidade](observabilidade.md)

A rota `/whiteboard` usará exclusivamente o Excalidraw como editor, com identidade Unifique. O serviço proposto `unifique-uwwhiteboard` ficará no namespace `uw-whiteboard` do K3s. Validar DNS e TLS de `whiteboard.unifique.cloud` antes da publicação.

| Fases | Entrega e critério de aceite |
|---|---|
| 01 a 02 | Inventariar o ambiente, fixar versões e revisar licenças. Integrar o editor à sessão do Workspace e testar diagramas Mermaid, teclado, toque e temas Unifique. |
| 03 a 05 | Provisionar um espaço privado por cliente. Persistir metadados no PostgreSQL e objetos privados no Dell ECS S3. Validar salvamento automático, reconexão, conflitos e recuperação após falha. |
| 06 a 07 | Homologar Excalidraw Room, presença e edição simultânea. Autorizar cada conexão e operação. Testar leitura, edição, expiração e revogação durante a sessão. |
| 08 a 09 | Restaurar versões e organizar bibliotecas e modelos. Validar importações, sanitização e exportação para PNG, SVG, PDF e Excalidraw. |
| 10 a 11 | Usar exclusivamente Logz.io para observabilidade, sem conteúdo dos quadros ou credenciais. Validar LGPD, limites de carga e isolamento entre clientes na API, salas, histórico e S3 com duas contas de QA. |
| 12 | Testar restauração consistente do banco e dos objetos, CI/CD, reversão e alertas. Publicar somente após homologação e autorização. |

### 3.9 UW S3

[Especificação funcional, arquitetura e critérios de homologação](uws3.md) · [Escopo do backend](uws3-backend.md) · [Observabilidade](observabilidade.md)

O UW S3 será um aplicativo integrado em `/s3` para clientes que já contrataram armazenamento de objetos S3 da Unifique. O Dell ECS permanece como fonte de verdade. O Workspace oferece uma interface autenticada para buckets e objetos usando as credenciais próprias do cliente. O produto será independente do UW Drive e não administrará contas, namespaces ou quotas do ECS.

| Fase | Entrega e critério de aceite |
|---|---|
| 01 Descoberta | Conferir estrutura, autenticação, autorização e tenants do Workspace. Validar versão e capacidades do ECS em produção, endpoint, endereçamento, região, namespace e operações suportadas. Selecionar SDK compatível mantido e documentar a matriz de suporte. |
| 02 Interface | Integrar a rota `/s3`, launcher e SVG próprio ao shell, navegação, tema e acessibilidade existentes. Validar uso desktop e mobile. |
| 03 Sessão protegida | Conectar com Access Key e Secret Key fornecidas pelo cliente. Fixar endpoint no servidor, verificar TLS, validar com leitura permitida, associar a sessão ao usuário e tenant, impor TTL e desconectar com revogação. Não persistir chaves no navegador, banco, logs ou telemetria. |
| 04 Buckets e objetos | Implementar listagem autorizada, navegação por prefixos e paginação. Mostrar apenas metadados realmente retornados. Diferenciar erros de autenticação, permissão, indisponibilidade e configuração. |
| 05 Transferências | Implementar upload e download por streaming no backend, com limites, progresso, cancelamento, timeout e controle de concorrência. Homologar operações multipart no ECS antes de habilitá-las. Usar pré-visualização segura e evitar emissão pública de links assinados. |
| 06 Operações opcionais | Habilitar criação ou exclusão somente quando autorizada e validada no produto contratado. Tratar exclusões múltiplas com confirmação e resultados por objeto. Implementar cópia, movimentação e renomeação apenas se a compatibilidade ECS for comprovada. |
| 07 Isolamento e segurança | Testar pelo menos dois tenants de laboratório, credenciais com permissões diferentes, sessão expirada, abuso, CSRF, Unicode e falhas TLS. Confirmar que um usuário não consegue reusar a sessão, acessar buckets ou objetos de outra conta. Não usar credenciais reais de clientes nos testes. |
| 08 CI/CD e operação | Reaproveitar GitHub Actions e releases do RDK-Kube. Executar lint, typecheck, testes, build e análise de dependências. Manter o deployment atual se o módulo permanecer no frontend e backend existentes. Usar Logz.io sem registrar segredos, conteúdo, URLs assinadas ou identificadores de alta cardinalidade. |
| 09 Liberação | Documentar configurações, compatibilidade validada e limitações reais. Revisar restauração, auditoria e reversão. Publicar e implantar somente após homologação ECS, aprovação de segurança e autorização de produção. |

**Critérios obrigatórios para ativar o UW S3**

- [ ] Login válido do Workspace e autorização explícita de cliente contratado, com escopo isolado por usuário e tenant.
- [ ] Chaves aceitas somente na sessão protegida do servidor, com endpoint controlado pela infraestrutura e validação TLS habilitada.
- [ ] Conexão, buckets, paginação e operações comprovados em Dell ECS de homologação. MinIO sozinho não comprova compatibilidade ECS.
- [ ] A listagem respeita permissões parciais de bucket e não apresenta números, quotas, regiões ou capacidades presumidos.
- [ ] Arquivos grandes são transmitidos sem carregamento integral em memória. Transferências interrompidas e multipart incompleto recebem tratamento definido.
- [ ] Dois tenants de QA não acessam sessões, buckets, objetos, metadados, links ou APIs entre si.
- [ ] Segredos não aparecem em respostas, armazenamento persistente do navegador, logs, métricas, traces, imagens, manifests ou testes.
- [ ] Nenhum teste destrutivo executado em buckets reais de clientes. Operações opcionais só aparecem se suportadas e autorizadas.
- [ ] Layout, teclado, leitor de tela, temas e recarga direta da rota verificados.
- [ ] Runbook, backup, observabilidade Logz.io, limites operacionais e reversão revisados antes da produção.

### 3.10 UW Music

[Requisitos do produto](produto.md)

O UW Music será um aplicativo em `/music`, baseado no Funkwhale e integrado ao Workspace. A proposta inclui bibliotecas privadas por conta, música e podcasts, com reprodução persistente durante a navegação. O domínio de serviço proposto é `music.unifique.cloud`. Usar o ícone `uw-music.svg` disponível no repositório ou no diretório `/opt/uw`, após validar sua origem e inclusão no CI/CD.

| Fase | Entrega e critério de aceite |
|---|---|
| 01 Descoberta | Fixar versão do Funkwhale, revisar licença e APIs, validar suporte a OIDC/SSO e registrar limites de personalização e operação. |
| 02 Integração | Adicionar `/music` ao launcher e navegação, com identidade Unifique e autenticação central. Preservar navegação e estado do player entre rotas. |
| 03 Conteúdo | Homologar bibliotecas privadas, álbuns, artistas, playlists, favoritos, histórico e upload autorizado. Validar reprodução e permissões por conta. |
| 04 Armazenamento | Avaliar Dell ECS pelo endpoint S3 contratado, com credenciais segregadas do serviço. Definir limites, formatos e política de retenção antes de habilitar uploads. |
| 05 Operação | Integrar PostgreSQL/Redis com isolamento lógico e credenciais próprias, K3s, GitHub Actions e Logz.io. Desabilitar federação pública inicialmente. |
| 06 Liberação | Testar isolamento entre contas, acessibilidade, responsividade, restauração, atualização e reversão. Avançar para homologação e produção mediante aprovação. |

### 3.11 UW Tube

[Requisitos do produto](produto.md)

O UW Tube será um aplicativo em `/tube`, baseado no PeerTube e integrado ao Workspace. A proposta inclui canais individuais e empresariais, vídeos públicos ou privados, transmissão ao vivo e streaming adaptativo. O domínio de serviço proposto é `tube.unifique.cloud`. Usar o ícone `uw-tube.svg` disponível no repositório ou no diretório `/opt/uw`, após validar sua origem e inclusão no CI/CD.

| Fase | Entrega e critério de aceite |
|---|---|
| 01 Descoberta | Fixar versão do PeerTube e FFmpeg, revisar licenças, dependências de transcodificação e requisitos de capacidade, além de validar OIDC/SSO e APIs. |
| 02 Integração | Adicionar `/tube` ao launcher e navegação, com identidade Unifique e autenticação central. Integrar canais à identidade de conta/tenant. |
| 03 Conteúdo | Homologar upload e gestão de vídeos, canais individuais e empresariais, inscrições, comentários, playlists, favoritos e controles de privacidade. |
| 04 Mídia | Validar FFmpeg, HLS adaptativo, lives, limites de recursos e compatibilidade Dell ECS S3 com credenciais segregadas. Definir cotas e retenção. |
| 05 Operação | Integrar PostgreSQL/Redis com isolamento lógico e credenciais próprias, K3s, GitHub Actions e Logz.io. Desabilitar federação pública inicialmente. |
| 06 Liberação | Testar autorização de vídeos e APIs entre tenants, proteção de uploads, escala de transcodificação, restauração, atualização e reversão. Avançar para homologação e produção mediante aprovação. |

**Critérios compartilhados de liberação para UW Music e UW Tube**

- [ ] Revisar as licenças e obrigações de marca dos projetos base antes de distribuir imagens ou oferecer os serviços.
- [ ] Com contas sintéticas de dois tenants, comprovar isolamento de bibliotecas, mídia, metadados, canais, sessões, APIs e tarefas assíncronas.
- [ ] Não registrar conteúdo, credenciais S3, tokens ou URLs assinadas em logs, métricas, traces ou dados de demonstração.
- [ ] Validar backup e restauração coordenados de banco, objetos e configurações, além de limites operacionais e custo de armazenamento/transcodificação.
- [ ] Usar exclusivamente Logz.io para observabilidade; não introduzir Zabbix.
- [ ] Criar `docs/uwmusic.md` e `docs/uwtube.md` com arquitetura, dependências, segurança, Kubernetes, CI/CD, operação e pendências antes da implementação.

### 3.12 UW Notes

[Implementação, formatos, segurança e critérios de homologação](uwnotes.md)

O UW Notes usa Tiptap para edição rica e o PostgreSQL do appstore para persistência privada por conta. Novas alterações usam JSON ProseMirror. Conteúdo legado permanece intacto até ser editado, quando passa ao formato canônico e tem a versão anterior preservada.

- [ ] Verificar reconhecimento de JSON, HTML, HTML escapado, Markdown e texto puro, preservando tags que estejam em blocos de código.
- [ ] Homologar formatação depois de salvar, recarregar, editar e reabrir, além de salvamento automático, importação/exportação e visualização sanitizada.
- [ ] Testar histórico e restauração de versões sem perda do conteúdo atual e sem acesso cruzado entre contas.
- [ ] Criar e validar backup PostgreSQL antes de aplicar a criação da tabela de versões em produção.
- [ ] Manter o UW Docs inalterado no fluxo de armazenamento e confirmar regressões do editor compartilhado.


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
| 5.4 | Integrar Logz.io para logs, métricas e rastreamento distribuído | ❌ Pendente |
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

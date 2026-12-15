# https://github.com/Unifique-One/uw.git
- Unifique Workspace
-------------------------------------------
# Paleta de cores
Índigo
#1C1085
Ciano
#08CFE8
Azul
#06A9EC
Amarelo
#FFDB00
-------------------------------------------
- icone e logo oficial do Unifique Workspace: unifique-workspace.svg
------------------------------------------------------------------
# Arquitetura recomendada - Ecossistema Unifique Workspace
- Frontend próprio · Next.js · TypeScript
-----
uw/
├── apps/
│   └── web/
├── services/
│   ├── uw-core/
│   ├── uw-wopi/
│   └── uw-worker/
├── integrations/
│   ├── stalwart/
│   │   ├── jmap/
│   │   ├── mail/
│   │   ├── calendar/
│   │   ├── contacts/
│   │   ├── files/
│   │   ├── sharing/
│   │   └── admin/
│   ├── livekit/
│   ├── keycloak/
│   ├── collabora/
│   └── matrix/
├── packages/
│   ├── ui/
│   ├── sdk/
│   └── types/
├── assets/
│   └── branding/
│       └── unifique-workspace.svg
├── deploy/
│   ├── compose/
│   ├── helm/
│   └── argocd/
├── infra/
│   ├── terraform/
│   └── ansible/
├── observability/
├── tests/
├── docs/
│   ├── projeto.md
│   ├── ARCHITECTURE.md
│   ├── STALWART.md
│   ├── LIVEKIT.md
│   ├── SECURITY.md
│   └── ROADMAP.md
└── README.md
---------------------
# UW - STALWART FIRST ARCHITECTURE

## DIRETRIZ OBRIGATÓRIA E IMUTÁVEL

O Unifique Workspace NÃO utilizará Nextcloud.

É proibido instalar, integrar, adicionar como dependência ou propor Nextcloud como componente da arquitetura.

Remova todas as referências ao Nextcloud dos documentos, diagramas, manifests, arquivos Compose, dependências e planejamento arquitetural do UW.

Não remova arquivos ou volumes externos existentes sem autorização.

## ARQUITETURA CENTRAL

O Unifique Workspace será fundamentado em dois motores principais:

1. LiveKit como motor de comunicação em tempo real.
2. Stalwart como motor de e-mail, armazenamento de arquivos e colaboração corporativa.

Repositórios de referência:

https://github.com/stalwartlabs/stalwart

https://github.com/livekit/livekit

https://github.com/keycloak/keycloak

https://github.com/CollaboraOnline/online

https://github.com/element-hq/synapse

Documentação obrigatória:

https://stalw.art/docs/

https://docs.livekit.io/

## STALWART FIRST

Analise profundamente a documentação e a versão estável disponível do Stalwart.

Utilize os recursos nativos do Stalwart antes de introduzir qualquer serviço complementar.

Implemente integrações para:

- JMAP Mail
- JMAP Calendar
- JMAP Contacts
- JMAP File Storage
- JMAP Sharing
- JMAP Sieve
- SMTP
- IMAP
- CalDAV
- CardDAV
- WebDAV
- WebDAV ACL
- ManageSieve
- Agendamento de reuniões
- Convites iCalendar
- Compartilhamento de recursos
- Gerenciamento de quotas
- Pesquisa de conteúdo
- Administração de contas e domínios

Valide quais recursos estão disponíveis na edição Community e quais exigem licença Enterprise.

Não introduza dependência de funcionalidades Enterprise sem aprovação.

## UW JMAP SDK

Desenvolva um SDK próprio em Go para comunicação com Stalwart.

O SDK deverá possuir:

- Descoberta de sessão JMAP.
- Descoberta dinâmica de capabilities.
- Autenticação segura.
- Gerenciamento de contas.
- Requisições HTTP com timeout.
- Context cancellation.
- Tratamento estruturado de erros.
- Batching de chamadas JMAP.
- Paginação.
- Upload e download de blobs.
- Sincronização incremental.
- Push notifications quando suportadas.
- Retry seguro com exponential backoff.
- Testes unitários e de integração.

Não implemente métodos JMAP fictícios.

Utilize exclusivamente métodos e capabilities documentados e suportados pela versão instalada.

## UW MAIL

Desenvolva um cliente de e-mail corporativo próprio com identidade visual Unifique.

Funcionalidades planejadas:

- Caixa de entrada.
- Enviados.
- Rascunhos.
- Arquivados.
- Spam.
- Lixeira.
- Conversas agrupadas.
- Pesquisa.
- Filtros.
- Anexos.
- Assinaturas.
- Identidades de envio.
- Respostas automáticas.
- Regras Sieve.
- Notificações.
- Integração com contatos e calendário.

O Stalwart será responsável pelo processamento e armazenamento de e-mails.

## UW CALENDAR

Utilize exclusivamente Stalwart como backend de calendário.

Implemente:

- Visualização diária, semanal e mensal.
- Eventos recorrentes.
- Convites.
- Disponibilidade dos participantes.
- Calendários compartilhados.
- Salas e recursos quando suportados.
- Lembretes.
- Integração com Unifique Meet.

Ao agendar uma videoconferência, o UW deverá associar o evento do Stalwart a uma reunião LiveKit utilizando um identificador seguro.

Não exponha credenciais LiveKit nos convites.

## UW CONTACTS

Utilize Stalwart como backend de contatos.

Implemente:

- Contatos pessoais.
- Contatos compartilhados.
- Grupos.
- Pesquisa.
- Importação e exportação vCard.
- Integração com UW Mail e UW Calendar.

## UW DRIVE

O Stalwart será o backend oficial de arquivos do UW.

Utilize JMAP File Storage como protocolo preferencial e WebDAV como alternativa de compatibilidade.

Desenvolva um gerenciador de arquivos próprio.

Implemente:

- Arquivos e diretórios.
- Upload e download.
- Movimentação e renomeação.
- Pesquisa.
- Compartilhamento.
- Permissões.
- Quotas.
- Visualização de arquivos.

Não acesse diretamente o bucket interno do Stalwart para contornar suas permissões.

O Stalwart deverá permanecer como autoridade sobre os metadados, arquivos e permissões.

## UW DOCS

Utilize Collabora Online como motor de edição colaborativa.

Desenvolva o serviço uw-wopi em Go para integração entre Collabora e Stalwart.

O serviço deverá implementar os endpoints WOPI necessários, incluindo:

- CheckFileInfo.
- GetFile.
- PutFile.
- Lock.
- Unlock.
- RefreshLock.

Valide os mecanismos de bloqueio, concorrência, versionamento e gravação disponíveis.

Implemente proteção contra sobrescrita concorrente e perda de dados.

Tokens WOPI deverão possuir validade limitada e escopo restrito ao usuário e documento.

Não declare a integração funcional antes de validar edição, salvamento e concorrência em laboratório.

## IDENTIDADE CENTRALIZADA

Utilize Keycloak como provedor de identidade.

Valide a integração OIDC com Stalwart, LiveKit e os demais serviços.

Não presuma que o mesmo token de acesso seja aceito por todos os componentes.

Valide issuer, audience, scopes, roles e mapeamento de contas.

## INFRAESTRUTURA

Stack proposta:

- K3s.
- containerd.
- PostgreSQL.
- Ceph RGW ou outro S3 compatível aprovado.
- Valkey.
- NATS JetStream.
- Traefik.
- Cert-manager.
- Keycloak.
- OpenTelemetry.
- Zabbix.
- Grafana.
- Loki.
- Helm.
- Argo CD.
- Terraform.
- Ansible.

Utilize somente os componentes necessários para cada fase.

Valide a compatibilidade dos backends de armazenamento com a versão escolhida do Stalwart.

Não execute múltiplas réplicas do Stalwart sem validar os requisitos oficiais de clustering e licenciamento.

Preserve a VM UNIFIQUE-MEET com Podman.

## BRANDING

Preserve o arquivo unifique-workspace.svg.

Paleta obrigatória:

- Indigo: #1C1085
- Ciano: #08CFE8
- Azul: #06A9EC
- Amarelo: #FFDB00

Mantenha o padrão visual em todos os módulos.

## EXECUÇÃO

1. Analise o repositório local /opt/uw.
2. Leia docs/projeto.md.
3. Atualize a arquitetura para Stalwart First.
4. Remova dependências e referências arquiteturais ao Nextcloud.
5. Documente as capacidades reais do Stalwart.
6. Crie a estrutura do UW JMAP SDK.
7. Prepare um ambiente Stalwart isolado para desenvolvimento.
8. Implemente autenticação e conexão JMAP.
9. Implemente UW Mail como primeira integração funcional com Stalwart.
10. Integre UW Calendar e Unifique Meet.
11. Implemente UW Contacts.
12. Implemente UW Drive.
13. Desenvolva a prova de conceito WOPI com Collabora.
14. Prepare Helm Charts e documentação K3s.
15. Execute testes e documente os resultados.

Trabalhe incrementalmente.

Não modifique serviços de produção.

Não invente funcionalidades concluídas.

O objetivo é construir uma plataforma corporativa real, utilizando ao máximo as capacidades nativas do Stalwart, integrada ao LiveKit e com frontend inteiramente próprio do Unifique Workspace.

Inicie a implementação.
-------------------------------------
# Bulwark + Stalwart 
- O Bulwark DEVE TER SEM FRONTEND COMPLETAMENTE PERSONALIZADO PENSANDO NO BRANDING DA UNIFIQUE
###################################33
- Como ficaria a suíte completa
- slogam: Unifique Workspace
"Tudo conectado. Em um só lugar."
Comunicação
UW Meet


UW Mail


UW Chat


UW Voice



Produtividade
UW Calendar


UW Contacts


UW Drive


UW Docs


UW Sheets


UW Slides


UW Notes


UW Whiteboard



Negócios
UW Sign


UW Forms


UW Projects


UW Tasks


UW Booking


UW Automate


UW Vault


UW AI


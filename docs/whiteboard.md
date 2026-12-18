# UNIFIQUE WORKSPACE | UW WHITEBOARD

## 1. Objetivo

Criar ou atualizar exclusivamente o arquivo `docs/whiteboard.md` no repositório https://github.com/Unifique-One/uw.

Definir a arquitetura completa do UW Whiteboard utilizando o Excalidraw como motor gráfico exclusivo.

Cada cliente deverá possuir seu próprio ambiente privado de quadros digitais, com armazenamento permanente, colaboração em tempo real e compartilhamento autorizado.

Manter o escopo exclusivamente em:

https://workspace.unifique.cloud/whiteboard

## 2. Identificação

| Componente | Definição |
|---|---|
| Produto | UW Whiteboard |
| Serviço | unifique-uwwhiteboard |
| Frontend | workspace.unifique.cloud/whiteboard |
| Backend proposto | whiteboard.unifique.cloud |
| Motor gráfico | Excalidraw |
| Colaboração | Excalidraw Room |
| Infraestrutura | Kubernetes K3s |
| Namespace | uw-whiteboard |
| Banco de dados | PostgreSQL |
| Object Storage | Dell ECS S3 |
| Observabilidade | Logz.io |
| Documentação | docs/whiteboard.md |

## 3. Regras obrigatórias

- Utilizar exclusivamente Excalidraw como motor gráfico.
- Utilizar Excalidraw Room para colaboração, mediante homologação.
- Não utilizar Zabbix.
- Não utilizar Grafana.
- Não utilizar Loki.
- Não utilizar Prometheus como dependência obrigatória.
- Utilizar Logz.io como plataforma de observabilidade.
- Não utilizar Nextcloud.
- Não utilizar tldraw.
- Não depender do Excalidraw+.
- Não utilizar Docker Swarm.
- Não integrar outros aplicativos do Workspace.
- Não criar uma instalação Kubernetes por cliente.
- Não criar um banco de dados por cliente.
- Não desenvolver um motor gráfico próprio.
- Não desenvolver algoritmos criptográficos próprios.
- Não utilizar dados fictícios para simular funcionalidades operacionais.
- Não utilizar travessões nas documentações.
- Preservar a identidade visual da Unifique.
- Respeitar as licenças open source.
- Priorizar funcionalidades nativas.
- Evitar dependências e serviços desnecessários.

## 4. Projetos open source

### Excalidraw

Motor principal de edição gráfica.

Repositório:

https://github.com/excalidraw/excalidraw

Documentação:

https://docs.excalidraw.com/

Pacote:

`@excalidraw/excalidraw`

Licença de referência: MIT.

### Excalidraw Room

Servidor de comunicação colaborativa em tempo real.

Repositório:

https://github.com/excalidraw/excalidraw-room

Licença de referência: MIT.

### Excalidraw Libraries

Bibliotecas reutilizáveis de elementos gráficos.

Repositório:

https://github.com/excalidraw/excalidraw-libraries

Validar individualmente as licenças dos elementos utilizados.

### Mermaid

Conversão de diagramas declarativos em elementos gráficos, conforme compatibilidade com o Excalidraw.

Repositório:

https://github.com/mermaid-js/mermaid

Licença de referência: MIT.

### PostgreSQL

Persistência dos metadados, permissões, usuários e versões dos quadros.

Repositório:

https://github.com/postgres/postgres

### Socket.IO

Comunicação em tempo real.

Repositório:

https://github.com/socketio/socket.io

### PDF-lib

Exportação de quadros para PDF, caso necessária.

Repositório:

https://github.com/Hopding/pdf-lib

### DOMPurify

Sanitização de conteúdo HTML e SVG, quando aplicável.

Repositório:

https://github.com/cure53/DOMPurify

### OpenTelemetry

Coleta e encaminhamento de telemetria para o Logz.io, caso necessário.

Repositório:

https://github.com/open-telemetry/opentelemetry-collector

Não instalar automaticamente todos os projetos listados.

Validar versões, licenças, compatibilidade e necessidade técnica.

## 5. Análise inicial

Antes de escrever a documentação:

1. Analisar o AGENTS.md.
2. Analisar a estrutura existente do repositório.
3. Analisar o frontend atual do UW Whiteboard.
4. Identificar a tecnologia utilizada no frontend.
5. Identificar a autenticação existente.
6. Identificar o mecanismo de criação de contas.
7. Analisar o código-fonte do Excalidraw.
8. Analisar o Excalidraw Room.
9. Identificar funcionalidades nativas.
10. Identificar funcionalidades que precisam de desenvolvimento.
11. Identificar mecanismos de persistência.
12. Identificar mecanismos de colaboração.
13. Identificar mecanismos criptográficos.
14. Avaliar PostgreSQL.
15. Avaliar Dell ECS S3.
16. Analisar a infraestrutura K3s em modo de leitura.
17. Identificar a configuração existente do Logz.io.
18. Registrar versões e commits analisados.
19. Documentar riscos e limitações.

Não modificar outros aplicativos.

## 6. Arquitetura

Utilizar uma infraestrutura centralizada e multi-tenant.

```text
UW Whiteboard
    |
    +-- whiteboard.unifique.cloud
            |
            +-- Ingress / TLS
            |
            +-- Excalidraw
            |
            +-- Excalidraw Room
            |
            +-- UW Whiteboard API
            |
            +-- PostgreSQL
            |
            +-- Dell ECS S3
            |
            +-- Logz.io
```

Responsabilidades:

| Componente | Responsabilidade |
|---|---|
| Excalidraw | Edição e renderização gráfica |
| Excalidraw Room | Comunicação colaborativa |
| UW Whiteboard API | Autorização, persistência e gerenciamento |
| PostgreSQL | Metadados, permissões e versões |
| Dell ECS S3 | Snapshots, imagens e arquivos |
| Logz.io | Observabilidade |
| K3s | Orquestração |

O Excalidraw Room não deverá ser considerado um backend SaaS completo.

Desenvolver somente os componentes complementares necessários.

## 7. Multi-tenancy

Cada cliente deverá possuir seu próprio ambiente lógico.

```text
unifique-uwwhiteboard
    |
    +-- Cliente A
    |   +-- Quadros
    |   +-- Bibliotecas
    |   +-- Templates
    |   +-- Arquivos
    |   +-- Versões
    |
    +-- Cliente B
    |   +-- Quadros
    |   +-- Bibliotecas
    |   +-- Templates
    |   +-- Arquivos
    |   +-- Versões
    |
    +-- Cliente N
        +-- Ambiente privado
```

Garantir isolamento entre:

- Quadros.
- Arquivos.
- Imagens.
- Bibliotecas.
- Modelos.
- Histórico.
- Snapshots.
- Permissões.
- Sessões.
- Salas colaborativas.
- APIs.
- WebSockets.
- Object Storage.

Não confiar exclusivamente em filtros do frontend.

Validar autorização no backend para todas as operações.

## 8. Provisionamento automático

Cada nova conta deverá receber seu próprio ambiente UW Whiteboard.

```text
Conta criada
    |
UW Whiteboard Provisioner
    |
Validar identidade
    |
Criar ambiente lógico
    |
Aplicar permissões
    |
Aplicar cotas
    |
UW Whiteboard disponível
```

O provisionamento deverá ser automático, idempotente, auditável e resiliente.

Avaliar provisionamento sob demanda no primeiro acesso para reduzir complexidade.

Não criar Pods ou bancos de dados exclusivos por cliente.

## 9. Funcionalidades gráficas

Disponibilizar, conforme suporte:

- Canvas infinito.
- Desenho livre.
- Formas geométricas.
- Retângulos.
- Círculos.
- Elipses.
- Losangos.
- Linhas.
- Setas.
- Conectores.
- Textos.
- Imagens.
- Notas adesivas.
- Frames.
- Agrupamento.
- Alinhamento.
- Distribuição.
- Camadas.
- Bloqueio de elementos.
- Rotação.
- Redimensionamento.
- Zoom.
- Panorâmica.
- Grade.
- Cores.
- Opacidade.
- Desfazer.
- Refazer.
- Copiar.
- Colar.
- Duplicar.
- Atalhos de teclado.

Diferenciar funcionalidades nativas das funcionalidades que exigem desenvolvimento próprio.

## 10. Diagramas

Permitir a criação de:

- Fluxogramas.
- Mapas mentais.
- Organogramas.
- Diagramas UML.
- Diagramas de sequência.
- Diagramas de arquitetura.
- Diagramas de redes.
- Diagramas de datacenter.
- Diagramas de infraestrutura.
- Diagramas Kubernetes.
- Diagramas de microsserviços.
- Diagramas de processos.
- Diagramas de bancos de dados.
- Diagramas de segurança.
- Wireframes.
- Brainstorming.

Avaliar a conversão de Mermaid para elementos editáveis do Excalidraw.

Não adicionar outro motor gráfico.

Não anunciar suporte a tipos de diagramas Mermaid que não tenham sido homologados.

## 11. Bibliotecas

Disponibilizar bibliotecas reutilizáveis.

Categorias propostas:

```text
UW Whiteboard Libraries
    |
    +-- General
    +-- Networking
    +-- Datacenter
    +-- Cloud
    +-- Kubernetes
    +-- Linux
    +-- Virtualization
    +-- Security
    +-- Databases
    +-- Software Architecture
    +-- Business
    +-- Education
    +-- UML
    +-- Flowcharts
```

Contemplar bibliotecas pessoais, compartilhadas e públicas autorizadas.

Validar licenças de ícones, imagens e marcas.

## 12. Gerenciamento de quadros

Cada quadro deverá possuir:

- Identificador único.
- Identificador do proprietário.
- Identificador do tenant.
- Título.
- Descrição.
- Data de criação.
- Data de atualização.
- Versão.
- Permissões.
- Referências aos arquivos.
- Estado.
- Configurações.

Funcionalidades pretendidas:

- Criar.
- Editar.
- Renomear.
- Duplicar.
- Excluir.
- Restaurar.
- Favoritar.
- Organizar em pastas.
- Arquivar.
- Pesquisar.
- Compartilhar.
- Importar.
- Exportar.

## 13. Colaboração em tempo real

Utilizar Excalidraw Room como base.

Contemplar:

- Salas colaborativas.
- Cursores remotos.
- Presença de participantes.
- Identificação visual.
- Sincronização de elementos.
- Reconexão.
- Recuperação de sessões.
- Resolução de conflitos.
- Edição simultânea.
- Revogação de acesso.

Cada conexão deverá possuir autorização válida.

Não utilizar o identificador da sala como único mecanismo de autorização.

Preservar o protocolo de sincronização do Excalidraw.

Não adicionar Yjs ou outros mecanismos CRDT sem necessidade comprovada.

## 14. Compartilhamento

Definir os seguintes níveis conceituais:

| Permissão | Capacidade |
|---|---|
| Owner | Controle do quadro |
| Editor | Edição autorizada |
| Viewer | Visualização |
| Commenter | Comentários, quando implementados |

Contemplar:

- Convites.
- Compartilhamento privado.
- Links protegidos.
- Expiração.
- Revogação.
- Controle de acesso.
- Compartilhamento externo autorizado.

Os quadros deverão ser privados por padrão.

## 15. Persistência e salvamento

Implementar uma estratégia de persistência compatível com o formato nativo `.excalidraw`.

Contemplar:

- Salvamento automático.
- Salvamento manual.
- Snapshots.
- Histórico de versões.
- Recuperação após desconexão.
- Recuperação após falhas.
- Controle de concorrência.
- Integridade dos dados.
- Recuperação de versões anteriores.

Não utilizar exclusivamente LocalStorage como armazenamento permanente.

Não sobrescrever silenciosamente alterações concorrentes.

## 16. PostgreSQL

Utilizar PostgreSQL para persistência dos metadados.

Modelo conceitual:

```text
tenants
users
boards
board_permissions
board_versions
board_files
board_shares
libraries
templates
audit_events
```

Adaptar o modelo à arquitetura existente.

Contemplar:

- Índices.
- Chaves estrangeiras.
- Constraints.
- Transações.
- Migrações.
- Controle de concorrência.
- Isolamento entre tenants.
- Backup.
- Restauração.

Avaliar Row-Level Security como camada complementar de proteção.

Não criar um banco de dados por usuário.

## 17. Dell ECS S3

Utilizar o Dell ECS S3 como armazenamento pretendido para quadros, snapshots, imagens e arquivos.

Estrutura conceitual:

```text
uw-whiteboard/
    tenants/
        tenant-id/
            boards/
            snapshots/
            assets/
            libraries/
            exports/
```

Validar:

- Endpoint.
- TLS.
- AWS Signature V4.
- Path-style addressing.
- Multipart upload.
- URLs pré-assinadas.
- Criptografia.
- Versionamento.
- Retenção.
- Cotas.
- Isolamento.
- Backup.
- Restauração.

Não utilizar buckets públicos.

Não disponibilizar credenciais S3 no frontend.

Não permitir acesso cruzado entre tenants.

A aplicação deverá utilizar uma interface compatível com S3, sem dependência exclusiva de um fabricante.

## 18. Importação e exportação

Formatos pretendidos:

| Formato | Finalidade |
|---|---|
| .excalidraw | Documento editável |
| .excalidrawlib | Biblioteca de elementos |
| PNG | Exportação gráfica |
| SVG | Exportação vetorial |
| PDF | Exportação documental, mediante implementação |
| Mermaid | Importação de diagramas, conforme suporte |
| JSON | Formato estruturado compatível |

Validar as funcionalidades nativas antes de desenvolver recursos complementares.

Preservar a portabilidade dos documentos.

## 19. Identidade visual

Utilizar exclusivamente a identidade visual do Unifique Workspace.

```text
Primary Indigo: #1C1085
Cyan:           #08CFE8
Blue:           #06A9EC
Yellow:         #FFDB00
```

Contemplar:

- Logotipo UW Whiteboard.
- Favicon.
- Temas claro e escuro.
- Interface responsiva.
- Internacionalização pt-BR.
- Navegação.
- Dashboard de quadros.
- Editor gráfico.
- Indicadores de colaboração.
- Menu de compartilhamento.
- Histórico de versões.

Preservar o Design System existente.

Utilizar as APIs oficiais de personalização do Excalidraw.

Não manter forks desnecessários.

## 20. Interface

Estrutura proposta:

```text
UW Whiteboard
    |
    +-- Meus quadros
    +-- Recentes
    +-- Favoritos
    +-- Compartilhados
    +-- Pastas
    +-- Bibliotecas
    +-- Modelos
    +-- Lixeira
    +-- Configurações
```

O editor deverá utilizar o máximo possível da área disponível.

Priorizar simplicidade, desempenho e facilidade de utilização.

## 21. DNS

Domínio proposto:

`whiteboard.unifique.cloud`

Registro:

```text
Zona: unifique.cloud
Tipo: A
Nome: whiteboard
Destino: IPv4 do Load Balancer
TTL: 300
```

Não inventar endereços IP.

Validar o Ingress existente.

Utilizar HTTPS e WebSockets seguros.

## 22. Kubernetes K3s

Namespace proposto:

`uw-whiteboard`

```text
uw-whiteboard
    |
    +-- excalidraw-web
    +-- excalidraw-room
    +-- uw-whiteboard-api
    +-- postgresql
    +-- ingress
    +-- tls
    +-- backup
    +-- ecs-s3 externo
    +-- logz.io externo
```

O provisionador poderá fazer parte da API principal, evitando um microsserviço desnecessário.

Contemplar:

- Deployment.
- Service.
- Ingress.
- ConfigMap.
- Secret.
- ServiceAccount.
- RBAC.
- NetworkPolicy.
- ResourceQuota.
- LimitRange.
- Probes.
- SecurityContext.
- PersistentVolumeClaim, quando necessário.
- HorizontalPodAutoscaler, quando homologado.

Utilizar versões fixadas.

Não utilizar a tag latest em produção.

Avaliar a necessidade de Valkey somente quando a colaboração distribuída exigir comunicação entre réplicas.

## 23. Segurança

Contemplar:

- TLS.
- HSTS.
- Content Security Policy.
- Proteção contra XSS.
- Proteção contra CSRF.
- Proteção contra SSRF.
- Proteção contra IDOR.
- Rate limiting.
- Validação de uploads.
- Sanitização de SVG.
- Controle de sessões.
- Autorização de WebSockets.
- Isolamento multi-tenant.
- Proteção de credenciais.
- Limites de armazenamento.
- Limites de tamanho dos quadros.
- Proteção contra abuso.
- Auditoria.

Avaliar os mecanismos de criptografia de ponta a ponta do Excalidraw.

Documentar separadamente criptografia em trânsito, criptografia em repouso e criptografia de ponta a ponta.

Não afirmar que os quadros possuem criptografia de ponta a ponta sem validar todo o fluxo de persistência e colaboração.

## 24. Observabilidade exclusivamente com Logz.io

Plataforma oficial:

https://logz.io/

Utilizar exclusivamente o Logz.io como destino de observabilidade do UW Whiteboard.

Não utilizar Zabbix.

Não instalar Zabbix Agent.

Não criar templates Zabbix.

Não utilizar Grafana, Loki ou Prometheus como plataformas adicionais obrigatórias.

Avaliar a utilização do OpenTelemetry Collector para encaminhamento de telemetria ao Logz.io.

Reutilizar o coletor existente, caso esteja disponível e autorizado.

Monitorar:

- Disponibilidade da aplicação.
- Latência HTTP.
- Latência WebSocket.
- Conexões simultâneas.
- Salas colaborativas.
- Falhas de sincronização.
- Falhas de persistência.
- Falhas de upload.
- Falhas de autenticação.
- Falhas de autorização.
- Erros da API.
- CPU.
- Memória.
- Reinicializações de containers.
- Disponibilidade PostgreSQL.
- Disponibilidade ECS S3.
- Falhas de backup.

Não encaminhar:

- Conteúdo dos quadros.
- Imagens privadas.
- Documentos.
- Tokens.
- Cookies de sessão.
- Credenciais S3.
- Senhas.
- Chaves criptográficas.
- Informações pessoais desnecessárias.

Validar endpoints, região, protocolos, autenticação, retenção, custos e políticas de tratamento de dados do Logz.io.

Não contratar planos ou gerar custos sem autorização.

## 25. Backup e recuperação

Contemplar:

- Backup PostgreSQL.
- Backup dos objetos S3.
- Backup das configurações.
- Versionamento.
- Retenção.
- Criptografia.
- Verificação de integridade.
- Restauração.
- Recuperação de desastres.

Validar a consistência entre metadados e objetos armazenados.

Testar a recuperação de quadros e versões anteriores.

Não definir RPO ou RTO sem avaliar a infraestrutura.

## 26. LGPD

Documentar:

- Dados pessoais processados.
- Finalidade do tratamento.
- Controle de acesso.
- Retenção.
- Exclusão.
- Exportação.
- Compartilhamento.
- Localização dos dados.
- Segurança dos backups.
- Tratamento de incidentes.
- Transferência internacional de dados de telemetria, quando aplicável.

Não utilizar quadros dos clientes para treinamento de modelos de inteligência artificial.

## 27. Estrutura do repositório

Adaptar à estrutura existente.

Modelo conceitual:

```text
uw/
    apps/
        uw-whiteboard/
    services/
        unifique-uwwhiteboard/
    infrastructure/
        kubernetes/
            uw-whiteboard/
    docs/
        whiteboard.md
```

Imagem OCI proposta, quando necessária:

`ghcr.io/unifique-one/unifique-uwwhiteboard`

Não criar todos os diretórios automaticamente.

Não modificar outros aplicativos.

## 28. Engenharia de software

Aplicar as metodologias adequadas:

- Programação Orientada a Objetos.
- Programação Estruturada.
- Programação Funcional.
- Programação Procedural.
- Programação Orientada a Eventos.
- SOLID.
- DRY.
- KISS.
- Clean Architecture.
- API-first.
- DevOps.
- GitOps.
- Infrastructure as Code.
- Test-Driven Development.
- CI/CD.

Preservar TypeScript e React no motor gráfico.

Avaliar Go para componentes próprios somente se compatível com a arquitetura existente.

Não adicionar uma nova linguagem sem necessidade técnica.

## 29. CI/CD

Planejar:

- Lint.
- Formatação.
- Testes unitários.
- Testes de integração.
- Testes E2E.
- SAST.
- SCA.
- Secret scanning.
- Container scanning.
- SBOM.
- Verificação de licenças.
- Build OCI.
- Assinatura de imagens.
- Validação Kubernetes.
- Homologação.
- Rollback.

Não publicar imagens ou realizar push sem autorização.

## 30. QA

### Isolamento

- Criar dois usuários de homologação.
- Criar quadros independentes.
- Validar isolamento de arquivos.
- Validar isolamento de bibliotecas.
- Validar isolamento de versões.
- Bloquear acesso cruzado por API.
- Bloquear acesso cruzado por WebSocket.

### Editor

- Criar quadro.
- Editar elementos.
- Inserir imagens.
- Salvar.
- Reabrir.
- Importar.
- Exportar.
- Duplicar.
- Restaurar versões.

### Colaboração

- Conectar dois participantes autorizados.
- Editar simultaneamente.
- Verificar sincronização.
- Simular desconexão.
- Reconectar.
- Validar resolução de conflitos.
- Revogar acesso.
- Validar bloqueio de novas operações.

### Infraestrutura

- Reinicialização de Pod em homologação.
- Recuperação de conexões.
- Persistência.
- Indisponibilidade PostgreSQL.
- Indisponibilidade ECS S3.
- Backup.
- Restauração.
- Renovação TLS.

### Observabilidade

- Validar recebimento de logs no Logz.io.
- Validar recebimento de métricas e traces, quando contratados.
- Verificar ausência de credenciais.
- Verificar ausência de conteúdo privado.
- Validar tratamento de falhas no encaminhamento.

Não utilizar dados reais de clientes.

## 31. Roadmap

| Fase | Entrega |
|---|---|
| 01 | Análise do ambiente e upstream |
| 02 | Editor Excalidraw integrado |
| 03 | Persistência PostgreSQL e ECS S3 |
| 04 | Ambiente privado por cliente |
| 05 | Salvamento automático |
| 06 | Colaboração em tempo real |
| 07 | Compartilhamento e permissões |
| 08 | Histórico e versionamento |
| 09 | Bibliotecas e modelos |
| 10 | Observabilidade Logz.io |
| 11 | Segurança e homologação |
| 12 | Produção autorizada |

## 32. Licenciamento

Priorizar componentes open source.

Validar:

- Licenças.
- Dependências.
- Redistribuição.
- Modificação.
- Hospedagem comercial.
- Avisos legais.
- Marcas.
- Bibliotecas gráficas.
- Ícones.

Não depender do Excalidraw+.

Reconhecer que Dell ECS S3 e Logz.io são serviços proprietários externos autorizados como exceções à camada de software open source.

Não apresentar o conjunto completo como integralmente open source sem registrar essas exceções.

## 33. Matriz de decisões

| Componente | Definição | Status |
|---|---|---|
| Produto | UW Whiteboard | Confirmado |
| Motor gráfico | Excalidraw | Confirmado |
| Ambiente individual | Um por cliente | Definido |
| Colaboração | Excalidraw Room | Homologação pendente |
| Infraestrutura | K3s | Confirmado |
| Arquitetura | Multi-tenant centralizada | Definido |
| PostgreSQL | Persistência | Proposto |
| Dell ECS S3 | Object Storage | Homologação pendente |
| Logz.io | Observabilidade | Confirmado |
| OpenTelemetry | Encaminhamento | Proposto |
| Valkey | Comunicação distribuída | Opcional |
| Mermaid | Diagramas | Homologação pendente |
| Zabbix | Proibido | Descartado |
| Grafana | Fora do escopo | Descartado |
| Loki | Fora do escopo | Descartado |
| Excalidraw+ | Fora do escopo | Descartado |
| tldraw | Fora do escopo | Descartado |

## 34. Restrições operacionais

A tarefa inicial consiste exclusivamente em criar ou atualizar `docs/whiteboard.md`.

Não realizar implantação.

Não instalar dependências.

Não criar registros DNS.

Não alterar bancos de dados.

Não acessar valores de Secrets.

Não executar kubectl apply, delete ou patch.

Não executar helm install ou upgrade.

Não reiniciar serviços.

Não alterar outros aplicativos do Workspace.

Não instalar Zabbix.

Não criar contas no Logz.io.

Não gerar custos.

Não publicar imagens OCI.

Não realizar commits ou push sem autorização.

## 35. Entrega final

Criar ou atualizar exclusivamente:

`docs/whiteboard.md`

O documento deverá conter:

- Sumário navegável.
- Objetivo.
- Arquitetura.
- Diagramas Mermaid.
- Projetos open source.
- Stack tecnológica.
- Multi-tenancy.
- Provisionamento.
- Motor gráfico.
- Colaboração.
- Persistência.
- Compartilhamento.
- Identidade visual.
- PostgreSQL.
- Dell ECS S3.
- Kubernetes K3s.
- Logz.io.
- Segurança.
- LGPD.
- Backup.
- CI/CD.
- QA.
- Roadmap.
- Licenciamento.
- Matriz de decisões.
- Riscos.
- Pendências.
- Referências oficiais.

Ao finalizar, apresentar as decisões confirmadas, funcionalidades nativas, limitações, dependências e próximas etapas.

## 36. Resultado esperado

Construir o UW Whiteboard como uma plataforma de quadros digitais colaborativos, utilizando o Excalidraw como motor gráfico exclusivo.

Cada cliente deverá possuir seu próprio ambiente privado.

A infraestrutura será centralizada no K3s.

O PostgreSQL será utilizado para persistência dos metadados, mediante homologação.

O Dell ECS S3 será utilizado para armazenamento de objetos, mediante homologação.

O Logz.io será a plataforma exclusiva de observabilidade.

Não utilizar Zabbix.

Não integrar outros aplicativos do Workspace.

Iniciar exclusivamente pela documentação `docs/whiteboard.md`.

Aguardar autorização antes de iniciar a implementação.

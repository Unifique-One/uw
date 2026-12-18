# UNIFIQUE WORKSPACE | UW AUTOMATE

## 1. Identificação do projeto

- Produto: Unifique Workspace
- Aplicação: UW Automate
- Nome interno do serviço: `unifique-uwautomate`
- Empresa: Unifique
- Website corporativo: https://unifique.com.br
- Plataforma: https://workspace.unifique.cloud
- Aplicação: https://workspace.unifique.cloud/automate
- Repositório principal: https://github.com/Unifique-One/uw
- Upstream oficial: https://github.com/activepieces/activepieces
- Infraestrutura: Kubernetes K3s
- Object Storage: Dell ECS S3, sujeito à homologação.

## 2. Objetivo principal

Implementar o UW Automate como uma plataforma corporativa de automação de processos, integração de aplicações, execução de workflows e agentes autônomos de inteligência artificial.

Utilizar o Activepieces como motor oficial de automação, aproveitando suas funcionalidades nativas, arquitetura, conectores, editor visual, workers, agentes e mecanismos de execução.

Não desenvolver novamente funcionalidades que já existem no Activepieces.

O UW Automate deverá fazer parte do Unifique Workspace, mantendo uma experiência visual e operacional unificada com os demais aplicativos.

## 3. Regras fundamentais

- Utilizar obrigatoriamente o Activepieces como motor principal.
- Preservar todas as funcionalidades existentes do Unifique Workspace.
- Não utilizar n8n, Zapier, Windmill ou outras plataformas como substitutas.
- Não criar uma infraestrutura Kubernetes completa para cada usuário por padrão.
- Garantir isolamento lógico entre contas e organizações.
- Aproveitar os componentes existentes no cluster K3s.
- Não duplicar bancos de dados, serviços ou dependências desnecessariamente.
- Não utilizar Docker Swarm.
- Não utilizar dados fictícios para simular funcionalidades operacionais.
- Não apresentar funcionalidades como concluídas sem testes.
- Não utilizar travessões nas documentações e textos do frontend.
- Utilizar linguagem humana, profissional e técnica.
- Respeitar integralmente as licenças dos projetos utilizados.

## 4. Análise inicial obrigatória

Antes de implementar qualquer funcionalidade:

1. Ler integralmente o AGENTS.md existente.
2. Ler o pacote UW-CODEX-CONTEXT, caso esteja disponível.
3. Analisar a arquitetura atual do repositório Unifique-One/uw.
4. Analisar o frontend existente do UW Automate.
5. Identificar o sistema de autenticação atual.
6. Identificar como usuários e organizações são cadastrados.
7. Identificar os mecanismos existentes de provisionamento.
8. Analisar o cluster K3s exclusivamente em modo de leitura.
9. Identificar PostgreSQL, Redis, Ingress, certificados, StorageClasses e serviços disponíveis.
10. Analisar profundamente o código e a documentação oficial do Activepieces.
11. Identificar as diferenças entre Community e Enterprise.
12. Identificar quais funcionalidades podem ser reutilizadas legalmente.
13. Identificar riscos, dependências e incompatibilidades.

Não iniciar a implantação antes de apresentar o diagnóstico.

## 5. Arquitetura multi-tenant

Cada conta criada no Unifique Workspace deverá possuir seu próprio ambiente lógico UW Automate.

O ambiente individual deverá possuir:

- Identificador exclusivo.
- Workflows privados.
- Agentes de inteligência artificial próprios.
- Conectores individuais.
- Credenciais isoladas.
- Histórico de execuções.
- Configurações individuais.
- Cotas de utilização.
- Políticas de segurança.
- Logs e auditoria.
- Webhooks próprios.
- Agendamentos individuais.
- Templates personalizados.
- Permissões específicas.

Utilizar identificadores internos imutáveis, evitando utilizar nomes ou endereços de e-mail como identificadores primários.

Modelo conceitual:

```text
Unifique Workspace
    |
    UW Core
    |
    unifique-uwautomate
    |
    Activepieces
    |
    +-- Tenant A
    |   +-- Projeto pessoal A1
    |   +-- Projeto pessoal A2
    |   +-- Projeto compartilhado A
    |
    +-- Tenant B
    |   +-- Projeto pessoal B1
    |   +-- Projeto compartilhado B
    |
    +-- Tenant C
        +-- Projeto pessoal C1
```

Garantir que nenhum usuário consiga acessar workflows, credenciais, arquivos, agentes ou históricos pertencentes a outras contas sem autorização explícita.

O isolamento deverá ser aplicado no backend, e não apenas na interface gráfica.

## 6. Provisionamento automático

Implementar um mecanismo de provisionamento integrado ao cadastro de contas do Unifique Workspace.

Fluxo esperado:

```text
Conta criada
    |
Evento de cadastro
    |
UW Automate Provisioner
    |
Validar conta e organização
    |
Verificar plano contratado
    |
Criar ou recuperar projeto exclusivo
    |
Associar usuário ao projeto
    |
Aplicar permissões e cotas
    |
Registrar provisionamento
    |
Disponibilizar UW Automate
```

O provisionamento deverá ser:

- Automático.
- Assíncrono.
- Idempotente.
- Auditável.
- Resiliente.
- Recuperável.
- Seguro.
- Orientado a eventos.

Implementar mecanismos de retry, controle de concorrência, tratamento de falhas e reconciliação de estado.

Não criar projetos duplicados caso o usuário acesse o UW Automate diversas vezes.

Avaliar os mecanismos oficiais de provisionamento do Activepieces, incluindo `externalUserId` e `externalProjectId`, quando disponíveis na edição devidamente licenciada.

Não utilizar APIs privadas ou mecanismos que contornem restrições comerciais.

Caso a edição Community não disponibilize os recursos necessários, documentar a limitação e apresentar alternativas legítimas antes de implementar.

## 7. Ciclo de vida das contas

Implementar o gerenciamento completo do ciclo de vida dos ambientes UW Automate.

Estados sugeridos:

```text
PENDING
PROVISIONING
ACTIVE
SUSPENDED
ERROR
DEPROVISIONING
DELETED
```

Contemplar:

- Criação de conta.
- Ativação.
- Alteração de plano.
- Suspensão.
- Reativação.
- Transferência autorizada de propriedade.
- Exportação de workflows.
- Revogação de credenciais.
- Exclusão de conta.
- Retenção de dados.
- Recuperação após falhas.

A exclusão definitiva deverá respeitar as políticas de retenção, LGPD e mecanismos de aprovação existentes.

## 8. Identidade visual

Personalizar o Activepieces para utilizar a identidade visual do Unifique Workspace, dentro das permissões de licenciamento.

Nome comercial:

**UW Automate**

Nome interno:

`unifique-uwautomate`

Paleta:

```text
Primary Indigo: #1C1085
Cyan:           #08CFE8
Blue:           #06A9EC
Yellow:         #FFDB00
```

Preservar o Design System existente do Unifique Workspace.

Implementar ou adaptar:

- Logotipo UW Automate.
- Favicon.
- Menu lateral.
- Cabeçalho.
- Editor visual de workflows.
- Dashboard.
- Temas claro e escuro.
- Internacionalização pt-BR.
- Layout responsivo.
- Navegação integrada.
- Estados de carregamento.
- Tratamento visual de erros.
- Histórico de execuções.
- Gerenciamento de agentes.
- Gerenciamento de conectores.
- Gerenciamento de credenciais.

Não utilizar iframe como solução improvisada caso a integração oficial não esteja disponível.

Avaliar os mecanismos oficiais de embedding, SDK e personalização.

Preservar os avisos legais e atribuições exigidos pelas licenças.

## 9. Autenticação e autorização

O usuário deverá acessar o UW Automate utilizando sua conta existente do Unifique Workspace.

Não exigir um segundo cadastro quando houver um mecanismo de integração oficialmente suportado.

Avaliar:

- SSO.
- OAuth2.
- OpenID Connect.
- JWT.
- RBAC.
- Sessões.
- Expiração de tokens.
- Revogação de acesso.
- MFA.
- Autorização por organização.
- Autorização por projeto.
- Autorização por workflow.
- Autorização por conector.

Validar todas as permissões no backend.

Nunca confiar exclusivamente em identificadores de tenant fornecidos pelo navegador.

Não disponibilizar tokens administrativos do Activepieces ao frontend.

## 10. Infraestrutura Kubernetes K3s

Utilizar o cluster K3s existente.

Namespace proposto:

```text
uw-automate
```

Componentes propostos:

```text
uw-automate
    |
    +-- unifique-uwautomate-app
    +-- unifique-uwautomate-worker
    +-- unifique-uwautomate-provisioner
    +-- unifique-uwautomate-api
    +-- PostgreSQL
    +-- Redis
    +-- Dell ECS S3 externo
```

Avaliar a utilização do Helm Chart oficial do Activepieces.

Não instalar um novo PostgreSQL ou Redis caso existam serviços adequados, autorizados e devidamente isolados.

Implementar, conforme necessidade:

- Deployments.
- Services.
- Ingress.
- ConfigMaps.
- Secrets.
- ServiceAccounts.
- RBAC.
- NetworkPolicies.
- ResourceQuotas.
- LimitRanges.
- HorizontalPodAutoscaler.
- PodDisruptionBudget.
- Readiness Probes.
- Liveness Probes.
- Startup Probes.
- SecurityContext.
- Backup e restauração.

Separar a camada de aplicação dos workers quando suportado pela arquitetura oficial.

Avaliar o escalonamento dos workers conforme a quantidade de execuções e a profundidade das filas.

Fixar versões das imagens OCI. Não utilizar a tag latest em produção.

## 11. Dell ECS S3

Avaliar o Dell ECS S3 como armazenamento de objetos do UW Automate.

Bucket proposto:

```text
uw-automate
```

Utilizar exclusivamente mecanismos de armazenamento suportados pelo Activepieces.

Avaliar:

- Compatibilidade S3.
- AWS Signature V4.
- Endpoint personalizado.
- Path-style addressing.
- TLS.
- Upload e download.
- Multipart upload.
- Retenção.
- Criptografia.
- Cotas.
- Políticas de acesso.
- Backup.
- Recuperação de objetos.
- Isolamento entre organizações.

Não presumir que a integração com Dell ECS está funcional antes da homologação.

Não armazenar credenciais S3 no código-fonte.

Não utilizar URLs públicas permanentes para objetos privados.

## 12. Banco de dados e filas

Utilizar PostgreSQL para persistência conforme a arquitetura oficial do Activepieces.

Utilizar Redis ou implementação compatível devidamente homologada para gerenciamento das filas e demais funcionalidades exigidas pelo motor.

Avaliar:

- Alta disponibilidade.
- Pool de conexões.
- Backup.
- Recuperação.
- Replicação.
- Criptografia.
- Controle de acesso.
- Monitoramento.
- Isolamento.
- Retenção de execuções.
- Migrações de schema.

Não alterar diretamente tabelas internas do Activepieces para implementar funcionalidades que deveriam utilizar interfaces oficiais.

## 13. UW Autonomous

Planejar uma camada de agentes autônomos integrada ao UW Automate.

Nome interno proposto:

`unifique-uwautonomous`

Priorizar os recursos nativos de agentes e inteligência artificial do Activepieces antes de desenvolver um motor adicional.

Os agentes deverão possuir capacidade de:

- Interpretar objetivos.
- Planejar atividades.
- Selecionar ferramentas autorizadas.
- Executar workflows.
- Processar eventos.
- Consultar informações.
- Executar tarefas agendadas.
- Verificar resultados.
- Tratar falhas.
- Solicitar aprovações.
- Registrar decisões operacionais.
- Manter memória contextual isolada.
- Gerar relatórios.

O agente deverá funcionar continuamente no backend, sem depender de uma sessão aberta no navegador.

Implementar limites de execução, tempo, consumo de tokens, custos, concorrência e quantidade de ações.

Não permitir que o agente amplie suas próprias permissões.

## 14. Níveis de autonomia

Implementar um modelo de autonomia configurável.

### Nível 0: Manual

Executa exclusivamente mediante solicitação do usuário.

### Nível 1: Assistido

Analisa informações e apresenta recomendações.

### Nível 2: Supervisionado

Planeja atividades e solicita autorização antes de executar ações sensíveis.

### Nível 3: Autônomo controlado

Executa atividades previamente autorizadas, respeitando políticas, cotas e permissões.

### Nível 4: Autônomo adaptativo

Planeja, executa, verifica resultados e ajusta estratégias dentro de limites previamente estabelecidos.

Todos os níveis deverão possuir mecanismos de auditoria, interrupção de execução, revogação de acesso e controle administrativo.

Nenhum nível poderá ignorar políticas de segurança.

## 15. Agentes especializados

Planejar templates de agentes nativos:

- UW Personal Agent.
- UW Mail Agent.
- UW Calendar Agent.
- UW Infrastructure Agent.
- UW Security Agent.
- UW DevOps Agent.
- UW Backup Agent.
- UW Support Agent.
- UW Sales Agent.
- UW Executive Agent.
- UW Financial Agent.
- UW Research Agent.

Os agentes deverão ser disponibilizados como templates configuráveis.

Não ativar agentes automaticamente com acesso a dados sensíveis ou permissões administrativas.

Cada usuário poderá criar seus próprios agentes e definir objetivos, ferramentas, horários e níveis de autonomia.

## 16. Conectores nativos do Unifique Workspace

Desenvolver conectores próprios utilizando o framework oficial de Pieces do Activepieces em TypeScript.

Estrutura conceitual:

```text
uw-pieces/
    piece-uw-mail/
    piece-uw-calendar/
    piece-uw-contacts/
    piece-uw-drive/
    piece-uw-docs/
    piece-uw-sheets/
    piece-uw-slides/
    piece-uw-meet/
    piece-uw-chat/
    piece-uw-tasks/
    piece-uw-projects/
    piece-uw-ai/
    piece-uw-forms/
    piece-uw-sign/
    piece-uw-bookings/
    piece-uw-notes/
    piece-uw-vault/
    piece-uw-search/
    piece-uw-console/
    piece-uw-voice/
    piece-uw-whiteboard/
```

Cada Piece deverá possuir, quando aplicável:

- Autenticação.
- Actions.
- Triggers.
- Webhooks.
- Validação de entrada.
- Validação de saída.
- Tratamento de erros.
- Retry controlado.
- Rate limiting.
- Documentação.
- Testes automatizados.
- Controle de versão.

Não implementar conectores fictícios para aplicações que ainda não possuem APIs funcionais.

Priorizar inicialmente UW Mail, Calendar, Contacts e Drive utilizando as capacidades homologadas do Stalwart e JMAP.

## 17. Conectores de infraestrutura

O UW Automate deverá possuir capacidade de integração com ambientes corporativos de infraestrutura.

Planejar conectores para:

- Logz.io.
- Kubernetes.
- K3s.
- Proxmox VE.
- Proxmox Backup Server.
- VMware vCenter.
- VMware vCloud Director.
- NSX-T.
- Dell ECS S3.
- HashiCorp Vault.
- Terraform.
- Ansible.
- Jenkins.
- GitHub.
- GitLab.
- Linux.
- Grafana.
- Prometheus.
- Wazuh.
- PostgreSQL.
- FortiGate.
- APIs REST.
- Webhooks.
- MCP.

Priorizar conectores oficiais existentes antes de desenvolver novos.

Os conectores de infraestrutura deverão utilizar credenciais de menor privilégio.

Operações destrutivas, alterações em produção, exclusões e modificações de segurança deverão exigir autorização específica.

## 18. Templates de automação

Disponibilizar progressivamente templates como:

### Automação de incidentes

```text
Alerta do Logz.io
    |
Consultar métricas e logs
    |
Analisar incidente com IA
    |
Criar tarefa
    |
Notificar equipe
    |
Solicitar aprovação
    |
Executar runbook autorizado
    |
Validar resultado
    |
Registrar auditoria
```

### Automação de e-mails

```text
Novo e-mail
    |
Classificar mensagem
    |
Identificar prioridade
    |
Extrair informações
    |
Criar tarefa ou rascunho
    |
Notificar usuário
```

### Automação de backups

```text
Agendamento
    |
Consultar plataforma de backup
    |
Verificar resultado
    |
Identificar falhas
    |
Gerar relatório
    |
Notificar responsáveis
```

### Automação de reuniões

```text
Evento autorizado
    |
Consultar disponibilidade
    |
Criar reunião UW Meet
    |
Registrar UW Calendar
    |
Enviar convite UW Mail
```

Todos os templates deverão ser configuráveis e permanecer desativados até que o usuário autorize sua execução.

## 19. Segurança dos workers

Considerar que workflows podem executar código fornecido por usuários.

Implementar mecanismos de isolamento compatíveis com a arquitetura oficial do Activepieces.

Avaliar:

- Sandboxing.
- Containers não privilegiados.
- Root filesystem somente leitura, quando compatível.
- Restrições de capabilities.
- Seccomp.
- NetworkPolicies.
- Controle de tráfego de saída.
- Proteção contra SSRF.
- Proteção contra execução arbitrária fora do sandbox.
- Limites de CPU e memória.
- Limites de tempo.
- Isolamento de credenciais.
- Proteção contra escalonamento de privilégios.
- Proteção contra prompt injection.
- Proteção contra vazamento entre tenants.

Não disponibilizar o socket do Docker, credenciais administrativas do Kubernetes ou acesso irrestrito à rede corporativa aos workers.

Namespaces Kubernetes, isoladamente, não constituem uma barreira de segurança suficiente para execução de código não confiável.

## 20. Observabilidade

Integrar o UW Automate ao ecossistema de monitoramento do Unifique Workspace.

Priorizar:

- Logz.io.
- OpenTelemetry para instrumentação.

Monitorar:

- Disponibilidade da aplicação.
- Disponibilidade dos workers.
- Profundidade das filas.
- Execuções simultâneas.
- Execuções concluídas.
- Execuções com falha.
- Tempo médio de execução.
- Latência.
- Consumo de CPU.
- Consumo de memória.
- Consumo de armazenamento.
- Conexões PostgreSQL.
- Disponibilidade Redis.
- Disponibilidade ECS S3.
- Erros de provisionamento.
- Consumo de tokens de IA.
- Consumo por organização.
- Violações de políticas.
- Falhas de autenticação.

Utilizar métricas oficialmente disponíveis e implementar métricas próprias apenas quando necessário.

Não registrar senhas, tokens, conteúdo sensível ou credenciais nos logs.

## 21. Planos comerciais e cotas

Integrar o UW Automate ao sistema de planos existente do Unifique Workspace.

Permitir controle sobre:

- Quantidade de workflows.
- Quantidade de agentes.
- Execuções mensais.
- Execuções simultâneas.
- Conectores disponíveis.
- Consumo de IA.
- Armazenamento.
- Retenção de histórico.
- Frequência de agendamentos.
- Tempo máximo de execução.
- Projetos compartilhados.
- Recursos empresariais.

Não definir preços comerciais sem autorização.

As cotas deverão ser aplicadas no backend.

Avaliar a possibilidade de ambientes dedicados para clientes Enterprise que necessitem de isolamento adicional.

## 22. Licenciamento

Analisar obrigatoriamente:

- https://github.com/activepieces/activepieces
- https://github.com/activepieces/activepieces/blob/main/LICENSE
- https://github.com/activepieces/activepieces/tree/main/packages/ee
- https://www.activepieces.com/docs
- https://www.activepieces.com/pricing

O Activepieces Community possui núcleo sob licença MIT, enquanto determinados componentes Enterprise utilizam licença comercial.

Não remover verificações de licença.

Não desbloquear funcionalidades Enterprise artificialmente.

Não copiar código comercial para módulos próprios.

Não presumir que embedding, white-label, SSO, RBAC avançado e provisionamento automatizado estão disponíveis gratuitamente.

Documentar quais funcionalidades dependem de contratação comercial.

Caso existam impedimentos, apresentar alternativas legítimas para avaliação.

## 23. Estrutura do projeto

Adaptar a estrutura à organização existente do repositório.

Não criar diretórios duplicados.

Estrutura conceitual:

```text
uw/
    apps/
        uw-automate/
    services/
        unifique-uwautomate/
        uw-automate-provisioner/
        unifique-uwautonomous/
    packages/
        uw-automate-sdk/
        uw-agent-sdk/
        uw-pieces/
    infrastructure/
        kubernetes/
            uw-automate/
    docs/
        uw-automate/
            ARCHITECTURE.md
            DEPLOYMENT.md
            MULTITENANCY.md
            PROVISIONING.md
            SECURITY.md
            LICENSING.md
            CONNECTORS.md
            AUTONOMOUS.md
            OBSERVABILITY.md
            ROADMAP.md
            QA.md
```

## 24. Engenharia de software

Aplicar as metodologias e padrões adequados à arquitetura existente:

- Programação Orientada a Objetos.
- Programação Estruturada.
- Programação Funcional.
- Programação Orientada a Eventos.
- SOLID.
- DRY.
- KISS.
- Clean Architecture.
- Domain-Driven Design.
- Event-driven Architecture.
- API-first.
- DevOps.
- GitOps.
- Infrastructure as Code.
- Test-Driven Development.
- Continuous Integration.
- Continuous Delivery.

Não introduzir complexidade arquitetural sem justificativa.

Priorizar reutilização, modularidade, manutenção e compatibilidade com o upstream.

## 25. CI/CD

Planejar pipelines utilizando GitHub Actions ou a infraestrutura CI/CD existente.

Contemplar:

- Lint.
- Formatação.
- Testes unitários.
- Testes de integração.
- Testes E2E.
- Análise estática.
- Verificação de dependências.
- SCA.
- SAST.
- Secret scanning.
- Container scanning.
- SBOM.
- Build de imagens OCI.
- Assinatura de imagens.
- Versionamento.
- Validação de manifests Kubernetes.
- Validação de Helm Charts.
- Homologação.
- Rollback.

Imagem OCI proposta:

```text
ghcr.io/unifique-one/unifique-uwautomate
```

Não publicar imagens ou realizar push sem autorização.

## 26. QA e critérios de aceitação

Criar testes que comprovem:

- Criação de conta A.
- Criação de conta B.
- Provisionamento independente.
- Ausência de projetos duplicados.
- Isolamento entre contas.
- Isolamento de credenciais.
- Isolamento de arquivos.
- Isolamento de histórico.
- Bloqueio de acesso cruzado.
- Autenticação integrada.
- Criação de workflows.
- Execução de workflows.
- Agendamento.
- Recebimento de webhooks.
- Tratamento de falhas.
- Recuperação de workers.
- Aplicação de cotas.
- Suspensão de conta.
- Revogação de acesso.
- Auditoria.
- Backup e restauração.
- Proteção contra execução não autorizada.

Não considerar a plataforma pronta para produção sem comprovar o isolamento entre tenants.

## 27. Roadmap de implementação

### Fase 1: Discovery

- Auditoria do K3s.
- Auditoria do repositório UW.
- Análise do Activepieces.
- Validação de licenciamento.
- Definição da arquitetura.

### Fase 2: Foundation

- Preparação dos manifests.
- Configuração da aplicação.
- Configuração dos workers.
- Integração PostgreSQL.
- Integração Redis.
- Homologação ECS S3.

### Fase 3: Multi-tenancy

- Integração com UW Core.
- Provisionamento automático.
- Autenticação.
- Projetos pessoais.
- Projetos empresariais.
- Isolamento e cotas.

### Fase 4: Branding

- Identidade visual UW.
- Navegação.
- Integração com `/automate`.
- Internacionalização.
- Dashboard.

### Fase 5: Integrações

- UW Mail.
- UW Calendar.
- UW Contacts.
- UW Drive.
- Logz.io.
- Kubernetes.

### Fase 6: Autonomous

- Agentes de IA.
- Templates.
- Agendamentos.
- Políticas.
- Aprovações.
- Auditoria.

### Fase 7: Enterprise

- Alta disponibilidade.
- Segurança avançada.
- Governança.
- Escalabilidade.
- Backup e recuperação.
- Homologação comercial.

## 28. Restrições operacionais

Durante a auditoria inicial:

- Não alterar recursos do cluster K3s.
- Não executar kubectl apply.
- Não executar kubectl delete.
- Não executar kubectl patch.
- Não executar helm install ou upgrade.
- Não modificar DNS.
- Não acessar valores de Secrets.
- Não reiniciar serviços.
- Não alterar bancos de dados.
- Não publicar imagens OCI.
- Não realizar commits ou push.
- Não expor informações corporativas.
- Não instalar dependências sem autorização.

Após a auditoria, apresentar o plano de implementação e solicitar autorização antes de modificar a infraestrutura.

## 29. Entrega inicial obrigatória

Apresentar um relatório contendo:

1. Estado atual do Unifique Workspace.
2. Estado atual do UW Automate.
3. Inventário relevante do K3s.
4. Arquitetura oficial do Activepieces.
5. Compatibilidade com a infraestrutura existente.
6. Recursos Community e Enterprise.
7. Estratégia de provisionamento por conta.
8. Estratégia de isolamento multi-tenant.
9. Estratégia de integração Dell ECS S3.
10. Estratégia de autenticação.
11. Estratégia de agentes autônomos.
12. Riscos técnicos e comerciais.
13. Arquivos que deverão ser criados ou modificados.
14. Plano de implementação.
15. Critérios de aceitação.
16. Dependências e decisões pendentes.

## 30. Resultado esperado

Transformar o UW Automate em uma plataforma de automação corporativa integrada ao Unifique Workspace.

Cada conta deverá possuir seu próprio ambiente de automação, com capacidade de criar workflows, integrar aplicações, configurar agentes autônomos e executar atividades continuamente.

A infraestrutura deverá ser centralizada, escalável, segura, multi-tenant e administrada pela Unifique.

O Activepieces será o motor de automação.

O UW Automate será o produto.

O UW Autonomous será a camada de autonomia, caso os recursos nativos não sejam suficientes.

O K3s será a plataforma de execução.

O Dell ECS S3 será a camada de armazenamento pretendida, após homologação.

Inicie pela análise profunda do ambiente existente, do repositório Unifique-One/uw e do upstream Activepieces.

Não realize alterações durante a auditoria. Apresente o diagnóstico e aguarde autorização para iniciar a implementação.

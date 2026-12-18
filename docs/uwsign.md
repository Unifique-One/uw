# UNIFIQUE WORKSPACE | UW SIGN

## 1. Instrução principal

Criar ou atualizar o arquivo `docs/uwsign.md` no repositório oficial do Unifique Workspace.

O documento deverá estabelecer a arquitetura técnica, operacional e comercial do UW Sign, utilizando exclusivamente o Documenso como motor de assinatura eletrônica de documentos.

Antes de escrever o documento, analisar integralmente o AGENTS.md, a estrutura do repositório, o frontend existente e as documentações relacionadas.

Manter o escopo exclusivamente no UW Sign.

## 2. Identificação do projeto

- Empresa: Unifique
- Produto: Unifique Workspace
- Aplicação: UW Sign
- Nome interno: `unifique-uwsign`
- Website corporativo: https://unifique.com.br
- Plataforma: https://workspace.unifique.cloud
- Frontend: https://workspace.unifique.cloud/sign
- Backend proposto: https://sign.unifique.cloud
- Repositório principal: https://github.com/Unifique-One/uw
- Repositório upstream: https://github.com/documenso/documenso
- Documentação upstream: https://docs.documenso.com
- Motor exclusivo: Documenso
- Infraestrutura: Kubernetes K3s
- Namespace proposto: `uw-sign`
- Banco de dados proposto: PostgreSQL
- Object Storage pretendido: Dell ECS S3

## 3. Objetivo estratégico

Construir uma plataforma de assinatura eletrônica de documentos, hospedada na infraestrutura da Unifique.

Cada conta criada no Unifique Workspace deverá possuir seu próprio ambiente lógico de assinatura.

Cada cliente deverá conseguir:

- Enviar documentos.
- Assinar documentos.
- Solicitar assinaturas.
- Gerenciar signatários.
- Acompanhar documentos pendentes.
- Consultar documentos assinados.
- Criar modelos reutilizáveis.
- Consultar históricos.
- Consultar evidências de assinatura.
- Exportar documentos.
- Gerenciar suas configurações.

O UW Sign deverá oferecer uma experiência semelhante às plataformas DocuSign, Clicksign e ZapSign, respeitando as capacidades efetivamente suportadas pelo Documenso.

## 4. Regras fundamentais

- Utilizar exclusivamente o Documenso como motor de assinatura.
- Não utilizar DocuSeal.
- Não utilizar OpenSign.
- Não utilizar LibreSign.
- Não utilizar Nextcloud.
- Não utilizar Docker Swarm.
- Utilizar o cluster Kubernetes K3s existente.
- Não criar uma instalação completa do Documenso para cada cliente.
- Não criar um banco de dados exclusivo para cada cliente por padrão.
- Garantir isolamento lógico entre contas.
- Preservar os mecanismos criptográficos do upstream.
- Não desenvolver algoritmos criptográficos próprios.
- Não implementar mecanismos fictícios de assinatura.
- Não simular certificados digitais.
- Não apresentar assinaturas como qualificadas sem comprovação.
- Não utilizar dados fictícios para simular funcionalidades operacionais.
- Não utilizar travessões nos textos e documentações.
- Utilizar linguagem humana, técnica e profissional.
- Respeitar integralmente as licenças dos projetos utilizados.
- Não ampliar o escopo para outros aplicativos do Workspace.

## 5. Análise inicial obrigatória

Antes de definir a implementação:

1. Analisar o repositório Unifique-One/uw.
2. Analisar o frontend existente em `/sign`.
3. Identificar o fluxo atual de criação de contas.
4. Identificar o mecanismo de autenticação existente.
5. Analisar o código-fonte do Documenso.
6. Analisar a documentação oficial do Documenso.
7. Identificar a arquitetura do upstream.
8. Identificar as dependências obrigatórias.
9. Identificar os mecanismos de multi-tenancy.
10. Identificar as APIs disponíveis.
11. Identificar os mecanismos de provisionamento.
12. Identificar as funcionalidades Community e Enterprise.
13. Identificar os requisitos de assinatura digital.
14. Identificar os requisitos de certificados.
15. Identificar as opções de armazenamento.
16. Identificar os requisitos de envio de e-mails.
17. Analisar o K3s em modo de leitura.
18. Avaliar as obrigações de licenciamento.
19. Avaliar os requisitos jurídicos brasileiros.
20. Documentar riscos e dependências.

Não presumir que todas as funcionalidades comerciais estão disponíveis na edição Community.

Registrar a versão, tag ou commit upstream analisado.

## 6. Stack tecnológica

| Componente | Tecnologia |
|---|---|
| Motor de assinatura | Documenso |
| Linguagem | TypeScript |
| Frontend | React, conforme upstream |
| Backend | Arquitetura nativa do Documenso |
| Banco de dados | PostgreSQL |
| ORM | Conforme upstream |
| Object Storage | Dell ECS S3, mediante homologação |
| Assinatura PDF | Mecanismo nativo do Documenso |
| Certificados | Conforme modalidade de assinatura |
| Notificações | SMTP |
| Orquestração | Kubernetes K3s |
| Monitoramento | Logz.io |
| TLS | Infraestrutura existente |
| Backup | Infraestrutura Unifique |

Preservar as tecnologias utilizadas pelo upstream.

Não reescrever o Documenso em outra linguagem.

Não adicionar componentes sem necessidade técnica comprovada.

## 7. Arquitetura centralizada

Utilizar uma infraestrutura centralizada do Documenso.

Modelo conceitual:

```text
Unifique Workspace
    |
    +-- UW Sign
            |
            +-- sign.unifique.cloud
                    |
                    +-- Ingress / TLS
                    |
                    +-- Documenso
                    |
                    +-- PostgreSQL
                    |
                    +-- Dell ECS S3
                    |
                    +-- Signing Certificate
                    |
                    +-- SMTP
                    |
                    +-- Cliente A
                    +-- Cliente B
                    +-- Cliente C
                    +-- Cliente N
```

Cada cliente deverá possuir seu próprio ambiente lógico.

A infraestrutura será compartilhada, mas os documentos, permissões, históricos e configurações deverão permanecer segregados.

Não confundir isolamento lógico com isolamento físico.

Não presumir que o isolamento nativo do Documenso atende todos os requisitos comerciais sem homologação.

## 8. Multi-tenancy

Cada conta deverá possuir um ambiente individual de assinatura.

Cada ambiente deverá contemplar:

- Documentos privados.
- Documentos recebidos.
- Documentos enviados.
- Documentos assinados.
- Documentos pendentes.
- Rascunhos.
- Modelos reutilizáveis.
- Signatários.
- Configurações.
- Histórico.
- Evidências.
- Auditoria.
- Permissões.
- Cotas.

Modelo conceitual:

```text
unifique-uwsign
    |
    +-- Tenant A
    |   +-- Documents
    |   +-- Templates
    |   +-- Recipients
    |   +-- Signatures
    |   +-- Audit Logs
    |
    +-- Tenant B
    |   +-- Documents
    |   +-- Templates
    |   +-- Recipients
    |   +-- Signatures
    |   +-- Audit Logs
    |
    +-- Tenant C
        +-- Documents
        +-- Templates
        +-- Recipients
        +-- Signatures
        +-- Audit Logs
```

Validar os mecanismos nativos de contas, equipes e organizações.

Utilizar identificadores internos imutáveis.

Não confiar exclusivamente em filtros aplicados pelo frontend.

Garantir isolamento em:

- Banco de dados.
- Object Storage.
- APIs.
- Documentos.
- Modelos.
- Anexos.
- Evidências.
- Histórico.
- Logs.
- Webhooks.
- Sessões.
- Permissões.
- Links de assinatura.

O compartilhamento de documentos com signatários externos deverá ser explícito, autorizado e limitado ao documento correspondente.

## 9. Provisionamento automático

Cada conta criada no Unifique Workspace deverá receber seu próprio ambiente UW Sign.

Fluxo esperado:

```text
Conta criada
    |
Evento de provisionamento
    |
UW Sign Provisioner
    |
Validar identidade
    |
Verificar conta existente
    |
Criar ou associar ambiente individual
    |
Aplicar permissões
    |
Aplicar cotas
    |
Registrar auditoria
    |
UW Sign disponível
```

O provisionamento deverá ser:

- Automático.
- Assíncrono.
- Idempotente.
- Resiliente.
- Auditável.
- Orientado a eventos.
- Recuperável.

Utilizar APIs e mecanismos suportados pelo Documenso.

Não modificar diretamente as tabelas internas para provisionar usuários.

Não utilizar APIs privadas ou mecanismos que contornem restrições de licenciamento.

Caso o provisionamento automático dependa de funcionalidades Enterprise, documentar essa dependência e aguardar decisão comercial.

## 10. Ciclo de vida das contas

Planejar os seguintes estados:

```text
PENDING
PROVISIONING
AWAITING_ACTIVATION
ACTIVE
SUSPENDED
ERROR
DEPROVISIONING
DELETED
```

Contemplar:

- Criação.
- Ativação.
- Suspensão.
- Reativação.
- Alteração de identidade.
- Alteração de plano.
- Revogação de sessões.
- Exportação de documentos.
- Exclusão de conta.
- Retenção legal.
- Recuperação após falhas.

A exclusão de uma conta deverá considerar as obrigações legais de retenção de documentos e evidências.

Não excluir automaticamente documentos assinados quando houver obrigação de preservação.

## 11. Funcionalidades principais

### Documentos

- Upload de documentos PDF.
- Visualização de documentos.
- Gerenciamento de rascunhos.
- Organização de documentos.
- Pesquisa.
- Download.
- Exportação.
- Histórico.
- Duplicação, quando suportada.
- Arquivamento, quando suportado.

### Assinaturas

- Assinatura eletrônica.
- Assinatura individual.
- Múltiplos signatários.
- Ordem de assinatura.
- Assinatura sequencial.
- Assinatura paralela.
- Solicitação de assinatura.
- Assinatura por link.
- Assinatura por dispositivo móvel.
- Recusa de assinatura.
- Cancelamento de solicitações.
- Expiração de solicitações.

### Campos de documentos

- Assinatura.
- Rubrica.
- Nome completo.
- Data.
- Texto.
- E-mail.
- Checkbox.
- Campos personalizados, conforme suporte.

### Modelos

- Criação de templates.
- Reutilização de templates.
- Configuração de campos.
- Configuração de signatários.
- Duplicação de modelos.
- Gerenciamento de permissões.

### Notificações

- Solicitação de assinatura.
- Confirmação de assinatura.
- Lembretes.
- Expiração.
- Recusa.
- Cancelamento.
- Conclusão do documento.

### Evidências

- Histórico de eventos.
- Trilha de auditoria.
- Certificado de conclusão.
- Registro temporal.
- Integridade documental.
- Identificação dos signatários.
- Evidências de consentimento.

Todas as funcionalidades deverão ser classificadas conforme disponibilidade real na versão homologada.

## 12. Fluxo de assinatura

```text
Cliente cria documento
    |
Upload do PDF
    |
Configuração dos signatários
    |
Posicionamento dos campos
    |
Definição da ordem de assinatura
    |
Revisão do documento
    |
Envio da solicitação
    |
Notificação dos signatários
    |
Identificação e consentimento
    |
Assinatura
    |
Validação de conclusão
    |
Geração do documento final
    |
Registro de evidências
    |
Armazenamento seguro
```

O documento original deverá ser preservado conforme a arquitetura suportada.

O documento final deverá possuir mecanismos verificáveis de integridade.

Não permitir alterações silenciosas em documentos concluídos.

Qualquer alteração posterior deverá resultar em um novo fluxo documental ou invalidar explicitamente a assinatura anterior, conforme aplicável.

## 13. Estados dos documentos

Avaliar os estados nativos do Documenso e documentar sua correspondência com o seguinte modelo conceitual:

```text
DRAFT
PENDING
SENT
VIEWED
PARTIALLY_SIGNED
COMPLETED
DECLINED
CANCELLED
EXPIRED
ARCHIVED
```

Não criar estados redundantes quando o upstream já oferecer mecanismos equivalentes.

Cada alteração relevante deverá produzir um evento auditável.

## 14. Identidade visual

Nome comercial:

**UW Sign**

Nome interno:

`unifique-uwsign`

Paleta oficial do Unifique Workspace:

```text
Primary Indigo: #1C1085
Cyan:           #08CFE8
Blue:           #06A9EC
Yellow:         #FFDB00
```

Preservar o Design System existente.

Contemplar:

- Logotipo UW Sign.
- Favicon.
- Temas claro e escuro.
- Layout responsivo.
- Internacionalização pt-BR.
- Navegação.
- Dashboard.
- Editor de documentos.
- Interface de assinatura.
- Página pública do signatário.
- Página de conclusão.
- Modelos de e-mail.
- Mensagens de erro.
- Indicadores de progresso.

Avaliar os mecanismos oficiais de personalização do Documenso.

Não remover atribuições legais obrigatórias.

Não contornar restrições de white-label.

## 15. Organização da interface

Estrutura conceitual:

```text
UW Sign
    |
    +-- Visão geral
    +-- Novo documento
    +-- Meus documentos
    |   +-- Todos
    |   +-- Rascunhos
    |   +-- Pendentes
    |   +-- Assinados
    |   +-- Recusados
    |   +-- Cancelados
    |   +-- Expirados
    |
    +-- Recebidos
    +-- Modelos
    +-- Signatários
    +-- Histórico
    +-- Auditoria
    +-- Configurações
```

Exibir somente recursos efetivamente disponíveis.

Não apresentar funcionalidades futuras como operacionais.

## 16. Domínio e DNS

Domínio dedicado proposto:

`sign.unifique.cloud`

Registro DNS:

```text
Zona: unifique.cloud
Tipo: A
Nome: sign
Destino: IPv4 do Load Balancer ou Ingress
TTL: 300
```

Não inventar endereços IP.

Identificar a infraestrutura de entrada existente.

Organização proposta:

```text
workspace.unifique.cloud/sign
    Interface integrada do UW Sign

sign.unifique.cloud
    Serviço Documenso

sign.unifique.cloud/api
    APIs suportadas pelo upstream
```

Validar os caminhos reais das APIs.

Utilizar HTTPS obrigatório.

Garantir que signatários externos possam acessar exclusivamente os documentos para os quais foram autorizados.

Não expor serviços internos de banco de dados ou armazenamento.

## 17. Autenticação

Avaliar a integração do UW Sign com o mecanismo de identidade existente.

Contemplar:

- OpenID Connect.
- OAuth2.
- SSO.
- MFA.
- RBAC.
- Sessões.
- Expiração de tokens.
- Revogação de acesso.
- Reautenticação.
- Controle de permissões.

Diferenciar:

- Usuário proprietário do documento.
- Administrador de organização.
- Colaborador autorizado.
- Signatário externo.
- Visualizador autorizado.
- Administrador da infraestrutura.

O signatário externo não deverá necessariamente possuir uma conta completa no Unifique Workspace.

Avaliar os mecanismos nativos de identificação dos destinatários.

Não presumir que a posse de um link de assinatura comprova suficientemente a identidade de uma pessoa para todas as modalidades jurídicas.

## 18. Segurança dos links de assinatura

Avaliar os mecanismos nativos para:

- Tokens de acesso.
- Expiração.
- Revogação.
- Autenticação adicional.
- Verificação de e-mail.
- Código de acesso.
- Uso autorizado.
- Proteção contra reutilização indevida.
- Proteção contra enumeração de documentos.
- Proteção contra acesso cruzado.

Não registrar tokens de assinatura em logs públicos.

Não incluir informações confidenciais diretamente nas URLs.

Não permitir que um link conceda acesso a documentos não relacionados à solicitação.

## 19. Assinatura eletrônica e validade jurídica

Analisar a legislação brasileira aplicável.

Referências obrigatórias:

- Medida Provisória nº 2.200-2/2001.
- Lei nº 14.063/2020.
- Normas aplicáveis do Instituto Nacional de Tecnologia da Informação.
- Regulamentos da ICP-Brasil.
- LGPD.

Diferenciar claramente:

### Assinatura eletrônica simples

Utiliza mecanismos de identificação e associação da manifestação do signatário ao documento.

### Assinatura eletrônica avançada

Utiliza mecanismos que atendam aos requisitos legais aplicáveis de identificação, controle pelo signatário e integridade documental.

### Assinatura eletrônica qualificada

Utiliza certificado digital emitido no âmbito da ICP-Brasil, conforme requisitos legais aplicáveis.

Não presumir que uma assinatura produzida pelo Documenso seja automaticamente avançada ou qualificada.

Não afirmar que todos os tipos de documentos podem ser assinados utilizando qualquer modalidade.

A classificação jurídica deverá considerar o mecanismo de identificação, as evidências, o certificado utilizado e a natureza da transação.

Submeter as modalidades comerciais oferecidas à validação jurídica especializada.

## 20. Certificados digitais

Avaliar os mecanismos nativos de assinatura criptográfica de PDF do Documenso.

Contemplar:

- Certificados X.509.
- Certificados PKCS#12.
- Certificados A1.
- Certificados A3, quando tecnicamente aplicável.
- Cadeia de certificação.
- Autoridades certificadoras.
- Validação de certificados.
- Expiração.
- Revogação.
- Rotação.
- Proteção de chaves privadas.
- Assinatura remota.
- HSM, quando necessário.

Diferenciar o certificado utilizado pela plataforma para selar documentos do certificado individual de cada signatário.

Um certificado da Unifique não deverá ser apresentado como certificado pessoal de todos os clientes.

Não compartilhar uma chave privada de assinatura pessoal entre tenants.

Não gerar certificados fictícios para produção.

## 21. PAdES e integridade documental

Avaliar a compatibilidade do Documenso com os padrões de assinatura digital de PDF.

Contemplar:

- PAdES.
- CMS.
- PKCS#7.
- SHA-256 ou algoritmos aprovados e suportados.
- Validação de integridade.
- Validação da cadeia de certificação.
- Detecção de alterações posteriores.
- Múltiplas assinaturas.
- Preservação das assinaturas anteriores.

Avaliar os perfis:

- PAdES-B-B.
- PAdES-B-T.
- PAdES-B-LT.
- PAdES-B-LTA.

Não anunciar suporte a esses perfis sem validação técnica.

Não confundir a representação visual de uma assinatura com uma assinatura criptográfica.

## 22. Carimbo de tempo

Avaliar mecanismos confiáveis de registro temporal.

Contemplar:

- RFC 3161.
- Time Stamp Authority.
- Autoridades de Carimbo do Tempo.
- Sincronização NTP.
- UTC.
- Validação temporal.
- Evidências de longo prazo.

Não confundir o horário registrado pelo servidor com um carimbo de tempo emitido por uma autoridade confiável.

A integração com autoridades de carimbo do tempo deverá ser homologada separadamente.

## 23. Trilha de auditoria

Registrar os eventos relevantes do ciclo de vida documental.

Exemplos:

```text
DOCUMENT_CREATED
DOCUMENT_UPLOADED
RECIPIENT_ADDED
DOCUMENT_SENT
DOCUMENT_VIEWED
IDENTITY_VERIFIED
CONSENT_REGISTERED
DOCUMENT_SIGNED
DOCUMENT_COMPLETED
DOCUMENT_DECLINED
DOCUMENT_CANCELLED
DOCUMENT_EXPIRED
```

Adaptar os eventos aos mecanismos nativos do Documenso.

Avaliar o registro de:

- Identificador do documento.
- Identificador do evento.
- Identificador do signatário.
- Data e hora.
- Método de autenticação.
- Evidência de consentimento.
- Endereço IP, quando necessário e autorizado.
- User-Agent, quando necessário.
- Hash do documento.
- Resultado da operação.

Proteger a trilha de auditoria contra alterações não autorizadas.

Não armazenar dados pessoais excessivos.

Não afirmar que os registros são imutáveis sem mecanismos que comprovem essa propriedade.

## 24. Certificado de conclusão

Avaliar a geração de evidências de conclusão utilizando os recursos nativos do Documenso.

O certificado ou relatório deverá contemplar, conforme suporte:

- Identificação do documento.
- Identificação dos signatários.
- Datas relevantes.
- Histórico de assinatura.
- Evidências de autenticação.
- Integridade documental.
- Status final.
- Informações de validação.

Diferenciar certificado de conclusão de certificado digital ICP-Brasil.

Não utilizar a expressão certificado digital para um simples relatório de evidências.

## 25. Infraestrutura Kubernetes K3s

Namespace proposto:

`uw-sign`

Estrutura conceitual:

```text
uw-sign
    |
    +-- unifique-uwsign
    +-- uw-sign-provisioner
    +-- documenso
    +-- postgresql
    +-- signing-certificate
    +-- service
    +-- ingress
    +-- tls
    +-- backup
    +-- smtp externo
    +-- ecs-s3 externo
```

Avaliar a imagem OCI oficial:

```text
documenso/documenso
```

Confirmar a origem, versão e disponibilidade da imagem no registry oficial.

Utilizar versões fixadas.

Não utilizar a tag latest em produção.

Contemplar:

- Deployment.
- StatefulSet, quando necessário.
- Service.
- Ingress.
- ConfigMap.
- Secret.
- ServiceAccount.
- RBAC.
- NetworkPolicy.
- ResourceQuota.
- LimitRange.
- PersistentVolumeClaim.
- Readiness Probe.
- Liveness Probe.
- Startup Probe.
- SecurityContext.
- HorizontalPodAutoscaler, quando homologado.
- PodDisruptionBudget, quando aplicável.
- Backup.
- Restauração.

Não criar serviços redundantes sem necessidade técnica.

## 26. PostgreSQL

Utilizar PostgreSQL como tecnologia proposta de persistência.

Avaliar:

- Compatibilidade de versões.
- Banco de dados dedicado ao serviço.
- Usuário exclusivo.
- Privilégios mínimos.
- TLS.
- Pool de conexões.
- Migrações.
- Replicação.
- Backup.
- Restauração.
- Alta disponibilidade.
- Capacidade.
- Monitoramento.

Não criar um banco de dados por cliente.

Não modificar diretamente registros de documentos assinados.

Não alterar evidências de auditoria por operações administrativas no banco.

## 27. Dell ECS S3

Avaliar o Dell ECS S3 como armazenamento principal dos documentos, caso seja compatível com os mecanismos suportados pelo Documenso.

Estrutura conceitual:

```text
uw-sign
    |
    +-- originals/
    +-- documents/
    +-- signed/
    +-- evidence/
    +-- templates/
    +-- exports/
```

A estrutura apresentada é conceitual.

Preservar o formato de armazenamento nativo do Documenso.

Não alterar diretamente objetos gerenciados pelo aplicativo.

Validar:

- Endpoint S3.
- AWS Signature V4.
- TLS.
- Path-style addressing.
- Multipart upload.
- URLs pré-assinadas.
- Políticas de acesso.
- Criptografia.
- Versionamento.
- Retenção.
- Cotas.
- Isolamento.
- Backup.
- Restauração.
- Object Lock, quando disponível e aplicável.

Não presumir compatibilidade integral com AWS S3.

Não utilizar buckets públicos.

Não expor credenciais S3 no frontend.

Não permitir que clientes consultem diretamente objetos de outros tenants.

## 28. SMTP e notificações

Configurar o Documenso para utilizar um serviço SMTP autorizado.

Remetente proposto:

```text
UW Sign <sign@unifique.cloud>
```

Endereços adicionais candidatos:

```text
notifications@sign.unifique.cloud
noreply@sign.unifique.cloud
```

Validar os domínios e endereços efetivamente disponíveis.

Contemplar:

- Autenticação SMTP.
- TLS.
- SPF.
- DKIM.
- DMARC.
- Templates HTML.
- Internacionalização pt-BR.
- Lembretes.
- Notificações de conclusão.
- Tratamento de falhas.
- Controle de envio.
- Proteção contra abuso.

Não enviar documentos confidenciais como anexos por padrão sem avaliar a política de segurança.

Preferir links protegidos quando apropriado.

## 29. APIs e webhooks

Avaliar as APIs oficiais do Documenso.

Contemplar, conforme suporte:

- Criação de documentos.
- Upload.
- Gerenciamento de signatários.
- Configuração de campos.
- Envio de solicitações.
- Consulta de status.
- Download de documentos.
- Gerenciamento de templates.
- Consulta de evidências.
- Cancelamento.
- Webhooks.

Eventos conceituais:

```text
document.created
document.sent
document.signed
document.completed
document.declined
document.cancelled
document.expired
```

Utilizar os nomes reais dos eventos disponibilizados pelo upstream.

Implementar:

- Autenticação.
- Autorização.
- Rate limiting.
- Idempotência.
- Validação de payloads.
- Verificação de assinatura de webhooks.
- Proteção contra replay.
- Retries controlados.
- Auditoria.

Validar as funcionalidades disponíveis na edição licenciada.

## 30. Segurança operacional

Contemplar:

- TLS obrigatório.
- HSTS.
- Content Security Policy.
- Proteção contra XSS.
- Proteção contra CSRF.
- Proteção contra SSRF.
- Proteção contra IDOR.
- Proteção contra brute force.
- Rate limiting.
- MFA.
- RBAC.
- Isolamento multi-tenant.
- Gerenciamento seguro de segredos.
- Validação de arquivos.
- Limites de upload.
- Proteção contra PDFs maliciosos.
- Processamento isolado de documentos.
- Verificação de malware.
- Proteção de certificados.
- Proteção de chaves privadas.
- Controle de acesso administrativo.
- Auditoria.

Não executar conteúdo ativo ou scripts incorporados em documentos enviados por usuários.

Avaliar mecanismos de processamento seguro de PDFs.

Não permitir que administradores alterem silenciosamente documentos assinados ou evidências.

## 31. LGPD e privacidade

Documentar:

- Dados pessoais processados.
- Finalidade do tratamento.
- Bases legais aplicáveis.
- Responsabilidades do controlador e operador.
- Identificação dos signatários.
- Política de retenção.
- Política de exclusão.
- Exportação de dados.
- Direitos dos titulares.
- Controle de acesso.
- Tratamento de incidentes.
- Localização dos dados.
- Segurança dos backups.
- Compartilhamento de documentos.
- Preservação de evidências.

Não utilizar documentos dos clientes para treinamento de modelos de inteligência artificial.

Não enviar documentos a serviços externos sem autorização e base legal adequada.

Não registrar conteúdo integral de documentos nos logs operacionais.

## 32. Backup e recuperação de desastres

Planejar a proteção de:

- PostgreSQL.
- Documentos originais.
- Documentos assinados.
- Templates.
- Evidências.
- Trilhas de auditoria.
- Configurações.
- Certificados.
- Chaves privadas necessárias, mediante procedimentos seguros.

Contemplar:

- Backup criptografado.
- Retenção.
- Versionamento.
- Verificação de integridade.
- Controle de acesso.
- Recuperação de desastres.
- Testes periódicos de restauração.
- Proteção contra exclusão indevida.

Garantir consistência entre banco de dados e Object Storage.

Validar que documentos restaurados preservam suas assinaturas criptográficas.

Definir RPO e RTO somente após avaliação dos requisitos operacionais.

Não inventar compromissos de SLA.

## 33. Observabilidade

Utilizar o [Logz.io](observabilidade.md) para observabilidade do UW Sign. A coleta depende de homologação.

Monitorar:

- Disponibilidade HTTP.
- Disponibilidade HTTPS.
- Validade dos certificados TLS.
- Validade dos certificados de assinatura.
- Tempo de resposta.
- Disponibilidade PostgreSQL.
- Disponibilidade S3.
- Disponibilidade SMTP.
- CPU.
- RAM.
- Armazenamento.
- Quantidade de documentos processados.
- Quantidade de assinaturas concluídas.
- Falhas de assinatura.
- Falhas de processamento PDF.
- Falhas de upload.
- Falhas de envio de e-mail.
- Falhas de provisionamento.
- Falhas de autenticação.
- Erros de webhooks.
- Estado dos backups.
- Reinicializações de containers.

Avaliar OpenTelemetry para instrumentação quando necessário.

Não criar dependências adicionais sem justificativa.

Não registrar documentos, tokens, credenciais ou chaves privadas na telemetria.

## 34. Planos comerciais

Planejar mecanismos de controle sobre:

- Quantidade mensal de documentos.
- Quantidade de solicitações de assinatura.
- Quantidade de signatários.
- Tamanho máximo de documentos.
- Armazenamento.
- Templates.
- Organizações.
- Membros.
- APIs.
- Webhooks.
- Recursos de auditoria.
- Recursos empresariais.
- Modalidades de assinatura.

Não definir preços comerciais sem autorização.

Não inventar limites de planos.

Não implementar restrições que violem o licenciamento do upstream.

Avaliar os custos de certificados, carimbos de tempo e demais serviços externos.

## 35. Estrutura do repositório

Adaptar a implementação à estrutura existente.

Modelo conceitual:

```text
uw/
    apps/
        uw-sign/
    services/
        unifique-uwsign/
        uw-sign-provisioner/
    infrastructure/
        kubernetes/
            uw-sign/
    docs/
        uwsign.md
```

Não criar todos os diretórios automaticamente.

O arquivo `docs/uwsign.md` deverá ser a documentação central inicial.

Imagem OCI personalizada proposta, caso seja necessária:

```text
ghcr.io/unifique-one/unifique-uwsign
```

Priorizar imagens upstream quando não houver necessidade de modificações.

Não manter forks desnecessários.

## 36. Engenharia de software

Aplicar metodologias adequadas:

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
- Event-driven Architecture.
- DevOps.
- GitOps.
- Infrastructure as Code.
- Test-Driven Development.
- CI/CD.

Preservar a arquitetura nativa do Documenso.

Não introduzir microsserviços desnecessários.

Priorizar segurança, simplicidade, modularidade e manutenção.

## 37. CI/CD

Planejar pipelines contemplando:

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
- Versionamento.
- Validação Kubernetes.
- Validação Helm, quando aplicável.
- Homologação.
- Rollback.
- Testes de isolamento.
- Testes de integridade documental.
- Testes de assinatura criptográfica.

Não realizar publicação, implantação ou push sem autorização.

## 38. Licenciamento

Analisar obrigatoriamente:

- https://github.com/documenso/documenso
- https://docs.documenso.com
- https://documenso.com

O núcleo open source do Documenso utiliza AGPL-3.0.

Validar a licença da versão efetivamente selecionada e as condições adicionais aplicáveis aos componentes empresariais.

Diferenciar:

- Community Edition.
- Enterprise Edition.
- Funcionalidades comerciais.
- White-label.
- SSO.
- APIs.
- Webhooks.
- Provisionamento.
- Organizações.
- Assinatura incorporada.
- Redistribuição.
- Hospedagem comercial.

Avaliar as obrigações relacionadas a:

- Modificação de código.
- Disponibilização como serviço de rede.
- Disponibilização do código-fonte correspondente.
- Preservação de avisos legais.
- Dependências.
- Marcas.
- Personalização visual.

Não remover verificações de licença.

Não desbloquear funcionalidades Enterprise sem autorização.

Não apresentar o UW Sign como produto oficialmente certificado pelo Documenso.

## 39. QA e critérios de aceitação

### Provisionamento

- Criar conta A.
- Criar conta B.
- Provisionar ambientes independentes.
- Verificar ausência de contas duplicadas.
- Testar falhas de provisionamento.
- Testar recuperação idempotente.

### Isolamento

- Criar documentos no ambiente A.
- Criar documentos no ambiente B.
- Bloquear acesso cruzado.
- Bloquear manipulação de identificadores.
- Validar isolamento de templates.
- Validar isolamento de evidências.
- Validar isolamento de arquivos S3.
- Validar isolamento de APIs.
- Validar isolamento de sessões.

### Documentos

- Realizar upload de PDF.
- Criar rascunho.
- Configurar signatários.
- Adicionar campos.
- Definir ordem de assinatura.
- Enviar documento.
- Assinar documento.
- Recusar assinatura.
- Cancelar solicitação.
- Expirar solicitação.
- Baixar documento concluído.

### Assinatura e integridade

- Validar assinatura criptográfica.
- Validar cadeia de certificação.
- Validar integridade do PDF.
- Detectar alteração posterior.
- Validar múltiplas assinaturas.
- Validar certificado de conclusão.
- Validar trilha de auditoria.
- Validar evidências temporais.
- Validar a modalidade jurídica oferecida.

### Infraestrutura

- Testar persistência após reinicialização.
- Testar falha de Pod.
- Testar indisponibilidade PostgreSQL.
- Testar indisponibilidade S3.
- Testar indisponibilidade SMTP.
- Testar backup.
- Testar restauração.
- Testar renovação TLS.
- Testar recuperação de falhas.

### Segurança

- Testar acesso não autorizado.
- Testar enumeração de documentos.
- Testar manipulação de tokens.
- Testar expiração de links.
- Testar acesso cruzado.
- Testar PDFs maliciosos em ambiente isolado.
- Testar vazamento de informações em logs.
- Testar revogação de sessões.
- Testar webhooks falsificados.
- Testar proteção de certificados.

Utilizar exclusivamente contas, documentos e certificados de homologação.

Não utilizar documentos reais de clientes durante testes.

Não considerar o UW Sign pronto para produção sem comprovação de isolamento, integridade documental e adequação jurídica.

## 40. Roadmap

[Acompanhar no roadmap do Unifique Workspace](ROADMAP.md#37-uw-sign)

### Fase 1: Discovery

- Auditoria do repositório.
- Auditoria do K3s.
- Análise do Documenso.
- Análise de licenciamento.
- Análise jurídica.
- Definição da arquitetura.

### Fase 2: Foundation

- Documenso.
- PostgreSQL.
- Persistência.
- Ingress.
- TLS.
- SMTP.
- Certificado de homologação.
- Backup.
- Monitoramento inicial.

### Fase 3: Multi-tenancy

- Autenticação.
- Provisionamento.
- Ambientes individuais.
- Permissões.
- Cotas.
- Isolamento.
- Ciclo de vida das contas.

### Fase 4: Branding

- Identidade visual UW Sign.
- Integração com `/sign`.
- Internacionalização.
- Temas.
- Templates de e-mail.
- Interface de assinatura.

### Fase 5: Electronic Signature

- Documentos PDF.
- Signatários.
- Campos.
- Solicitações.
- Assinaturas.
- Evidências.
- Auditoria.
- Certificado de conclusão.

### Fase 6: Digital Signature

- Certificados digitais.
- PAdES.
- Validação criptográfica.
- Carimbo de tempo.
- Avaliação ICP-Brasil.
- Preservação de evidências.

### Fase 7: Enterprise

- Organizações.
- Equipes.
- Templates compartilhados.
- Permissões empresariais.
- APIs.
- Webhooks.
- Alta disponibilidade homologada.

### Fase 8: Production

- Homologação jurídica.
- Homologação comercial.
- Testes de segurança.
- Testes de carga autorizados.
- Recuperação de desastres.
- Documentação operacional.
- Atualizações de segurança.

## 41. Matriz de decisões

| Componente | Definição | Status inicial |
|---|---|---|
| Produto | UW Sign | Confirmado |
| Motor exclusivo | Documenso | Confirmado |
| Ambiente individual | Um por conta | Confirmado |
| Infraestrutura | K3s | Confirmado |
| Arquitetura | Serviço centralizado | Definido |
| Serviço | unifique-uwsign | Definido |
| Frontend | workspace.unifique.cloud/sign | Definido |
| Backend | sign.unifique.cloud | Proposto |
| Namespace | uw-sign | Proposto |
| PostgreSQL | Persistência | Proposto |
| Dell ECS S3 | Object Storage | Homologação pendente |
| SMTP | Notificações | Homologação pendente |
| Provisionamento | Automático | Homologação pendente |
| SSO | Identidade integrada | Homologação pendente |
| White-label | Identidade UW Sign | Homologação pendente |
| Certificados | Assinatura PDF | Homologação pendente |
| PAdES | Assinatura digital | Homologação pendente |
| ICP-Brasil | Assinatura qualificada | Expansão futura |
| RFC 3161 | Carimbo de tempo | Expansão futura |
| Logz.io | Monitoramento | Definido, integração pendente |
| Licenciamento | AGPL e recursos comerciais | Validação pendente |
| DocuSeal | Fora do escopo | Descartado |
| OpenSign | Fora do escopo | Descartado |
| LibreSign | Fora do escopo | Descartado |

Atualizar a matriz mediante evidências técnicas e decisões autorizadas.

## 42. Restrições operacionais

A tarefa inicial consiste exclusivamente na análise e criação ou atualização de `docs/uwsign.md`.

Não realizar implantação.

Não criar apontamentos DNS.

Não instalar dependências.

Não executar kubectl apply.

Não executar kubectl delete.

Não executar kubectl patch.

Não executar helm install ou upgrade.

Não alterar bancos de dados.

Não acessar valores de Secrets.

Não acessar documentos reais de clientes.

Não acessar chaves privadas de produção.

Não gerar certificados de produção.

Não contratar autoridades certificadoras.

Não enviar solicitações reais de assinatura.

Não enviar e-mails de teste para clientes.

Não reiniciar serviços.

Não publicar imagens OCI.

Não realizar commits ou push sem autorização.

Caso seja necessário modificar outros arquivos, apresentar previamente a justificativa.

## 43. Referências oficiais

Utilizar como fontes primárias:

- https://github.com/documenso/documenso
- https://docs.documenso.com
- https://documenso.com
- https://kubernetes.io/docs/
- https://docs.k3s.io/
- https://www.postgresql.org/docs/
- https://www.gov.br/iti/pt-br
- https://www.planalto.gov.br/ccivil_03/mpv/antigas_2001/2200-2.htm
- https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l14063.htm
- https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
- https://www.rfc-editor.org/rfc/rfc3161

Validar a disponibilidade e atualização das referências.

Não utilizar informações não verificadas como requisitos definitivos.

## 44. Entrega final

Criar ou atualizar exclusivamente:

`docs/uwsign.md`

O documento deverá conter:

- Sumário navegável.
- Objetivo estratégico.
- Arquitetura técnica.
- Diagramas Mermaid.
- Stack tecnológica.
- Repositórios oficiais.
- Multi-tenancy.
- Provisionamento automático.
- Autenticação.
- Identidade visual.
- Funcionalidades.
- Fluxos de assinatura.
- Certificados digitais.
- Integridade documental.
- Validade jurídica.
- Trilha de auditoria.
- Infraestrutura K3s.
- PostgreSQL.
- Dell ECS S3.
- SMTP.
- APIs.
- Webhooks.
- Segurança.
- LGPD.
- Backup.
- Observabilidade.
- Licenciamento.
- CI/CD.
- QA.
- Roadmap.
- Matriz de decisões.
- Riscos.
- Dependências.
- Pendências.
- Referências oficiais.

Ao finalizar, apresentar:

1. Arquivo criado ou atualizado.
2. Arquitetura identificada.
3. Versão upstream analisada.
4. Decisões confirmadas.
5. Funcionalidades nativas identificadas.
6. Funcionalidades dependentes de licença comercial.
7. Integrações pendentes.
8. Limitações técnicas.
9. Riscos de segurança.
10. Requisitos jurídicos.
11. Dependências operacionais.
12. Próxima etapa recomendada.

## 45. Resultado esperado

Transformar o UW Sign em uma plataforma de assinatura eletrônica de documentos, segura, escalável e hospedada na infraestrutura da Unifique.

Cada cliente deverá possuir seu próprio ambiente privado.

O Documenso será o único motor do produto.

O UW Sign será a identidade comercial.

O K3s será a plataforma de execução.

O PostgreSQL será a tecnologia proposta de persistência.

O Dell ECS S3 será a tecnologia pretendida para armazenamento documental, mediante homologação.

A arquitetura deverá preservar a integridade dos documentos, o isolamento entre clientes e a rastreabilidade das assinaturas.

Manter o escopo exclusivamente no UW Sign.

Inicie pela análise do ambiente existente e pela criação da documentação oficial em `docs/uwsign.md`.

Não inicie a implantação sem autorização.

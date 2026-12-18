# UNIFIQUE WORKSPACE | UW VAULT

## 1. Instrução principal

Criar ou atualizar o arquivo `docs/uwvault.md` no repositório oficial do Unifique Workspace.

Esse documento deverá ser a referência técnica e arquitetural oficial do UW Vault, contemplando gerenciamento de senhas, criptografia, provisionamento automático, isolamento entre usuários, autenticação, infraestrutura, segurança, observabilidade e integração com o Unifique Workspace.

Antes de escrever o documento, analisar integralmente o AGENTS.md, a estrutura do repositório e as documentações existentes.

Preservar todas as decisões anteriores que não tenham sido explicitamente substituídas.

## 2. Identificação do projeto

- Empresa: Unifique
- Produto: Unifique Workspace
- Aplicação: UW Vault
- Nome interno: `unifique-uwvault`
- Website corporativo: https://unifique.com.br
- Plataforma: https://workspace.unifique.cloud
- Aplicação: https://workspace.unifique.cloud/vault
- Backend proposto: https://vault.unifique.cloud
- Repositório principal: https://github.com/Unifique-One/uw
- Upstream oficial: https://github.com/dani-garcia/vaultwarden
- Infraestrutura: Kubernetes K3s
- Namespace proposto: `uw-vault`
- Motor de gerenciamento de senhas: Vaultwarden
- Persistência proposta: PostgreSQL

## 3. Objetivo principal

Implementar o UW Vault como um gerenciador de senhas e credenciais integrado ao Unifique Workspace.

Cada conta criada no Unifique Workspace deverá possuir seu próprio cofre digital privado, criptografado e independente dos demais usuários.

Utilizar uma infraestrutura centralizada do Vaultwarden, permitindo atender múltiplos clientes sem criar uma instalação exclusiva para cada conta.

O UW Vault deverá proporcionar uma experiência semelhante ao Bitwarden, mantendo a identidade visual e a integração com o ecossistema Unifique.

O produto deverá atender usuários pessoais e corporativos.

## 4. Regras fundamentais

- Utilizar exclusivamente o Vaultwarden como motor de gerenciamento de cofres.
- Não utilizar OpenBao.
- Não utilizar HashiCorp Vault como motor do produto.
- Não utilizar Infisical.
- Não adicionar External Secrets Operator como dependência obrigatória.
- Não utilizar Redis sem necessidade técnica comprovada.
- Não utilizar Docker Swarm.
- Utilizar o cluster K3s existente.
- Não criar um Pod exclusivo para cada cliente.
- Não criar um banco de dados exclusivo para cada cliente por padrão.
- Não desenvolver algoritmos criptográficos próprios.
- Preservar a arquitetura criptográfica do ecossistema Bitwarden.
- Não armazenar senhas mestras em texto simples.
- Não disponibilizar chaves de descriptografia aos administradores.
- Não permitir acesso cruzado entre cofres.
- Não utilizar dados fictícios para simular funcionalidades operacionais.
- Não utilizar travessões nos textos e documentações.
- Utilizar linguagem humana, técnica e profissional.
- Respeitar integralmente as licenças dos projetos utilizados.

## 5. Análise inicial obrigatória

Antes de definir a implementação:

1. Analisar o repositório Unifique-One/uw.
2. Analisar o frontend existente do UW Vault.
3. Identificar o sistema de autenticação atual.
4. Identificar o fluxo de criação de contas.
5. Identificar os mecanismos de provisionamento existentes.
6. Analisar a documentação oficial do Vaultwarden.
7. Analisar o código-fonte do Vaultwarden.
8. Analisar os clientes oficiais do Bitwarden.
9. Identificar os mecanismos de criptografia utilizados.
10. Identificar as possibilidades de integração com o UW Core.
11. Identificar os mecanismos de SSO disponíveis na versão selecionada.
12. Identificar as APIs e interfaces de provisionamento suportadas.
13. Analisar a infraestrutura K3s em modo de leitura.
14. Identificar PostgreSQL, StorageClasses, Ingress e certificados existentes.
15. Avaliar as obrigações da licença AGPL-3.0.
16. Identificar riscos técnicos, operacionais e comerciais.

Não presumir que todas as funcionalidades pretendidas são suportadas pelo upstream.

## 6. Arquitetura centralizada

Utilizar uma instalação lógica centralizada do Vaultwarden.

Modelo conceitual:

```text
Unifique Workspace
    |
    +-- UW Core
    |
    +-- UW Vault
            |
            +-- vault.unifique.cloud
                    |
                    +-- Ingress / TLS
                    |
                    +-- Vaultwarden
                    |
                    +-- PostgreSQL
                    |
                    +-- Persistent Storage
                    |
                    +-- Cofre Cliente A
                    +-- Cofre Cliente B
                    +-- Cofre Cliente C
                    +-- Cofre Cliente N
```

Cada cliente deverá possuir seu próprio cofre, com isolamento criptográfico e controle de acesso individual.

Não confundir isolamento lógico com isolamento físico de infraestrutura.

A arquitetura deverá permitir crescimento progressivo conforme a quantidade de clientes.

A possibilidade de múltiplas réplicas do Vaultwarden deverá ser homologada antes de ser adotada.

## 7. Funcionalidades do UW Vault

Disponibilizar progressivamente as funcionalidades nativas suportadas pelo Vaultwarden e pelos clientes compatíveis.

### Gerenciamento de senhas

- Cadastro de credenciais.
- Edição de credenciais.
- Exclusão de credenciais.
- Organização por pastas.
- Favoritos.
- Pesquisa local no cofre.
- Gerador de senhas.
- Gerador de passphrases.
- Preenchimento automático.
- Histórico de senhas, quando suportado.
- Identificação de credenciais duplicadas.
- Identificação de senhas fracas, quando suportado.

### Gerenciamento de informações privadas

- Notas seguras.
- Identidades.
- Cartões.
- Chaves de API.
- Tokens.
- Credenciais de aplicações.
- Chaves SSH, conforme compatibilidade.
- Passkeys, conforme compatibilidade.
- Campos personalizados.
- Anexos criptografados.

### Autenticação

- Autenticação multifator.
- TOTP.
- WebAuthn.
- FIDO2.
- Chaves de segurança.
- Desbloqueio biométrico nos clientes compatíveis.

### Portabilidade

- Importação de cofres.
- Exportação de cofres.
- Exportação criptografada, quando suportada.
- Migração de outros gerenciadores de senhas.

Não implementar funcionalidades inexistentes utilizando dados simulados.

## 8. Provisionamento individual

Cada nova conta do Unifique Workspace deverá receber automaticamente o direito de acesso ao UW Vault.

Fluxo esperado:

```text
Conta criada no Unifique Workspace
    |
UW Core
    |
Evento de cadastro
    |
UW Vault Provisioner
    |
Validar identidade
    |
Verificar conta existente
    |
Criar associação ou convite autorizado
    |
Usuário configura seu cofre
    |
Inicialização criptográfica no cliente
    |
Cofre disponível
```

O provisionamento deverá ser:

- Automático.
- Assíncrono.
- Idempotente.
- Resiliente.
- Auditável.
- Orientado a eventos.
- Recuperável.

Utilizar identificadores internos imutáveis para associar contas.

Não utilizar exclusivamente o endereço de e-mail como identificador primário do UW Core.

Avaliar os mecanismos oficiais de cadastro, convite e associação disponíveis no Vaultwarden.

Não modificar diretamente as tabelas internas do Vaultwarden para criar usuários.

Não gerar senhas mestras em nome dos clientes.

Não armazenar chaves privadas de usuários no serviço de provisionamento.

O provisionamento da conta não deverá substituir a inicialização criptográfica segura realizada pelo cliente.

## 9. Ciclo de vida das contas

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

- Criação de conta.
- Ativação do cofre.
- Alteração de e-mail.
- Alteração de plano.
- Suspensão.
- Reativação.
- Revogação de sessões.
- Exportação de dados.
- Exclusão de conta.
- Retenção de dados.
- Recuperação após falhas.

Avaliar as capacidades reais do Vaultwarden para cada operação.

A suspensão de uma conta deverá impedir novos acessos conforme as capacidades homologadas.

Considerar que dados anteriormente sincronizados em dispositivos podem continuar disponíveis offline.

Não prometer revogação retroativa de dados já descriptografados ou exportados pelo usuário.

## 10. Autenticação integrada

O UW Vault deverá utilizar a identidade existente do Unifique Workspace sempre que tecnicamente possível.

Avaliar:

- UW Core.
- OpenID Connect.
- OAuth2.
- SSO.
- MFA.
- WebAuthn.
- Gerenciamento de sessões.
- Revogação de tokens.
- Expiração de sessões.
- Reautenticação.
- Bloqueio automático do cofre.

Separar claramente autenticação de identidade e desbloqueio criptográfico do cofre.

O fato de um usuário estar autenticado no Workspace não significa que seu cofre esteja automaticamente descriptografado.

Caso a integração SSO não seja compatível com o modelo criptográfico ou com os clientes selecionados, preservar o mecanismo nativo de autenticação e desbloqueio do Vaultwarden.

Não implementar soluções que enfraqueçam a criptografia para proporcionar login transparente.

## 11. Criptografia e modelo de conhecimento zero

Preservar integralmente o modelo criptográfico suportado pelos clientes compatíveis.

Requisitos:

- Criptografia no cliente.
- Criptografia de ponta a ponta dos itens suportados.
- Derivação segura de chaves.
- Proteção da senha mestra.
- Proteção das chaves privadas.
- Proteção das chaves simétricas.
- Comunicação TLS.
- Integridade criptográfica.
- Descriptografia exclusivamente em clientes autorizados.

Avaliar os mecanismos suportados pelo upstream, incluindo Argon2id, PBKDF2 e AES-256, conforme a versão homologada.

Não modificar algoritmos, parâmetros ou formatos criptográficos sem justificativa técnica e avaliação especializada.

Os administradores da Unifique não deverão possuir acesso ao conteúdo descriptografado dos cofres pessoais.

Documentar quais metadados permanecem acessíveis ao servidor.

Não afirmar que todos os metadados são criptografados.

Não implementar backdoors, chaves mestras administrativas ou mecanismos ocultos de recuperação.

## 12. Recuperação de conta

Documentar claramente a diferença entre recuperação da identidade do Workspace e recuperação criptográfica do cofre.

Avaliar os mecanismos nativos disponíveis para:

- Recuperação de autenticação.
- Códigos de recuperação MFA.
- Acesso emergencial.
- Recuperação autorizada em organizações.
- Exportação criptografada.
- Backup individual.

Não prometer recuperação de uma senha mestra esquecida quando o modelo criptográfico não permitir.

Qualquer mecanismo empresarial de recuperação deverá ser transparente, autorizado e devidamente documentado.

## 13. Identidade visual

Nome comercial:

**UW Vault**

Nome interno:

`unifique-uwvault`

Paleta oficial do Unifique Workspace:

```text
Primary Indigo: #1C1085
Cyan:           #08CFE8
Blue:           #06A9EC
Yellow:         #FFDB00
```

Preservar o Design System existente.

Contemplar:

- Logotipo UW Vault.
- Favicon.
- Menu lateral.
- Cabeçalho.
- Temas claro e escuro.
- Layout responsivo.
- Internacionalização pt-BR.
- Navegação integrada ao Workspace.
- Tela de ativação.
- Tela de desbloqueio.
- Tela de bloqueio.
- Gerenciamento de credenciais.
- Gerenciamento de pastas.
- Configurações de segurança.
- Importação e exportação.
- Gerador de senhas.

Avaliar a personalização do web vault compatível com o Vaultwarden.

Não desenvolver um novo cliente criptográfico do zero.

Preservar os avisos legais, atribuições e obrigações de licenciamento.

Não utilizar marcas do Bitwarden de maneira que sugira uma parceria comercial inexistente.

## 14. Organização da interface

Estrutura proposta:

```text
UW Vault
    |
    +-- Meu cofre
    +-- Todos os itens
    +-- Favoritos
    +-- Senhas
    +-- Passkeys
    +-- Cartões
    +-- Identidades
    +-- Notas seguras
    +-- Chaves SSH
    +-- Pastas
    +-- Gerador de senhas
    +-- Segurança
    +-- Importar
    +-- Exportar
    +-- Configurações
    +-- Bloquear cofre
```

Exibir apenas funcionalidades efetivamente suportadas pela versão homologada.

A pesquisa de conteúdo criptografado deverá ocorrer no cliente autorizado.

Não indexar senhas, notas privadas ou outros conteúdos descriptografados no backend.

## 15. Domínio e DNS

Domínio dedicado proposto:

`vault.unifique.cloud`

Registro DNS:

```text
Zona: unifique.cloud
Tipo: A
Nome: vault
Destino: IPv4 do Load Balancer ou Ingress
TTL: 300
```

Não inventar endereços IP.

Identificar o Load Balancer existente.

Organização:

```text
workspace.unifique.cloud/vault
    Entrada integrada ao Workspace

vault.unifique.cloud
    Serviço Vaultwarden e web vault compatível
```

Utilizar HTTPS obrigatório.

Avaliar certificados TLS, WebSocket, políticas de origem, cookies e cabeçalhos de segurança.

Preservar a compatibilidade com os clientes existentes.

Não expor PostgreSQL, volumes persistentes ou interfaces administrativas diretamente à internet.

## 16. Infraestrutura Kubernetes K3s

Namespace proposto:

`uw-vault`

Estrutura conceitual:

```text
uw-vault
    |
    +-- unifique-uwvault
    +-- uw-vault-provisioner
    +-- vaultwarden
    +-- postgresql
    +-- persistent-volume
    +-- service
    +-- ingress
    +-- tls
    +-- backup
```

Avaliar a imagem OCI oficial do Vaultwarden:

```text
vaultwarden/server
```

Utilizar versões fixadas e homologadas.

Não utilizar a tag latest em produção.

Contemplar, conforme necessidade:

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
- PersistentVolumeClaim.
- Readiness Probe.
- Liveness Probe.
- Startup Probe.
- SecurityContext.
- PodDisruptionBudget, quando aplicável.
- Backup.
- Restauração.

Não criar serviços redundantes caso a infraestrutura existente possa ser reutilizada com segurança.

## 17. PostgreSQL

Utilizar PostgreSQL como tecnologia proposta para persistência do Vaultwarden.

Avaliar:

- Compatibilidade da versão.
- Banco de dados dedicado ao serviço.
- Usuário de banco exclusivo.
- Privilégios mínimos.
- TLS.
- Pool de conexões.
- Backup.
- Restauração.
- Replicação.
- Alta disponibilidade.
- Migrações.
- Capacidade.
- Monitoramento.

Não criar um banco de dados para cada usuário.

Não modificar diretamente os registros criptográficos dos cofres.

Não utilizar consultas administrativas para acessar informações privadas dos clientes.

## 18. Armazenamento persistente

Identificar todos os arquivos que precisam permanecer persistentes na versão selecionada do Vaultwarden.

Contemplar:

- Anexos criptografados.
- Arquivos de configuração.
- Chaves internas do servidor.
- Arquivos necessários ao funcionamento.
- Dados auxiliares.
- Backups.

Utilizar volumes persistentes compatíveis com o K3s.

Avaliar o Dell ECS S3 como destino de backups criptografados, mediante homologação.

Não presumir que o Vaultwarden suporta Dell ECS S3 diretamente como armazenamento primário de anexos.

Não utilizar montagens S3 como substituição de um filesystem convencional sem validar compatibilidade e consistência.

## 19. Backup e recuperação de desastres

Implementar uma estratégia de proteção completa dos dados.

Contemplar:

- Backup PostgreSQL.
- Backup dos volumes persistentes.
- Backup das configurações.
- Backup das chaves internas necessárias.
- Criptografia dos backups.
- Retenção.
- Versionamento.
- Verificação de integridade.
- Armazenamento externo.
- Recuperação de desastres.
- Testes periódicos de restauração.

Garantir consistência entre o banco de dados e os arquivos persistentes.

Avaliar o Dell ECS S3 como destino de backup.

Definir RPO e RTO após avaliação da infraestrutura e dos requisitos comerciais.

Não inventar compromissos de SLA.

Não armazenar senhas mestras dos clientes nos backups.

## 20. Integração com UW AI

O UW Vault deverá preservar sua independência criptográfica.

O UW AI não poderá:

- Ler automaticamente o conteúdo dos cofres.
- Consultar senhas privadas.
- Acessar chaves privadas.
- Indexar credenciais.
- Criar embeddings de senhas.
- Armazenar credenciais em memória.
- Enviar credenciais para provedores de IA.
- Desbloquear cofres automaticamente.
- Executar ações administrativas sobre cofres pessoais.

Não disponibilizar um conector MCP genérico com acesso ao conteúdo descriptografado do UW Vault.

Qualquer integração futura deverá ser explicitamente autorizada, limitada e avaliada sob a perspectiva de segurança.

## 21. Integração com UW Automate

O UW Automate utiliza o Activepieces como motor de automação.

O UW Vault não deverá ser utilizado como um gerenciador central de segredos de infraestrutura ou como backend automático de credenciais do Activepieces.

Não permitir que workflows acessem indiscriminadamente os cofres pessoais.

Não exportar senhas automaticamente para workflows.

Não transmitir senhas mestras ou chaves privadas entre aplicações.

O UW Vault deverá permanecer um produto de gerenciamento de senhas pessoais e corporativas.

## 22. Cofres empresariais

Avaliar como expansão opcional os recursos nativos de organizações e coleções.

Contemplar, conforme suporte:

- Organizações.
- Coleções compartilhadas.
- Convites.
- Grupos.
- Permissões.
- Compartilhamento autorizado.
- Administração de membros.
- Auditoria.
- Revogação de acesso.

O cofre pessoal deverá permanecer separado dos itens pertencentes às organizações.

Administradores empresariais não deverão receber acesso automático aos cofres pessoais dos colaboradores.

Documentar que credenciais anteriormente copiadas ou exportadas não podem ser recuperadas por simples revogação de acesso.

Não tornar organizações compartilhadas uma dependência obrigatória para disponibilizar cofres pessoais.

## 23. Aplicativos e extensões

Avaliar a compatibilidade com os clientes existentes do ecossistema Bitwarden.

Repositórios:

- https://github.com/dani-garcia/vaultwarden
- https://github.com/bitwarden/clients

Plataformas pretendidas:

- Navegador.
- Linux.
- Windows.
- macOS.
- Android.
- iOS.
- Chrome.
- Firefox.
- Edge.
- CLI.

Priorizar a compatibilidade com clientes existentes.

Não desenvolver aplicativos próprios durante a primeira fase.

Avaliar separadamente as licenças, marcas e condições de redistribuição dos clientes.

Possíveis produtos futuros:

```text
UW Vault Web
UW Vault Desktop
UW Vault Mobile
UW Vault Extension
UW Vault CLI
```

Esses produtos não fazem parte do escopo obrigatório inicial.

## 24. Segurança operacional

Implementar mecanismos de segurança compatíveis com o Vaultwarden.

Contemplar:

- TLS obrigatório.
- HSTS.
- Content Security Policy compatível.
- Proteção contra XSS.
- Proteção contra CSRF.
- Proteção contra brute force.
- Rate limiting.
- MFA.
- Proteção contra credential stuffing.
- Proteção contra enumeração de usuários.
- Controle de sessões.
- Bloqueio automático.
- Privilégios mínimos.
- NetworkPolicies.
- Controle de acesso administrativo.
- Proteção contra acesso cruzado.
- Gerenciamento seguro de configurações.
- Atualizações de segurança.
- Verificação de dependências.

Restringir ou desabilitar a interface administrativa pública.

Caso seja necessária, disponibilizá-la exclusivamente por rede administrativa autorizada.

Não expor o token administrativo.

Não permitir cadastro público independente do fluxo autorizado do Workspace.

Validar as configurações suportadas pela versão selecionada antes de aplicá-las.

## 25. LGPD e privacidade

Documentar:

- Dados pessoais processados.
- Finalidade do tratamento.
- Metadados acessíveis ao servidor.
- Política de retenção.
- Política de exclusão.
- Exportação de dados.
- Direitos dos titulares.
- Controle de acesso.
- Tratamento de incidentes.
- Responsabilidades operacionais.
- Localização dos dados.
- Segurança dos backups.

Não registrar conteúdos descriptografados dos cofres.

Não utilizar credenciais dos usuários para treinamento de modelos de inteligência artificial.

Não compartilhar dados privados com serviços externos sem autorização e base legal adequada.

## 26. Observabilidade

Integrar o UW Vault ao ecossistema de monitoramento da Unifique.

A plataforma definida é [Logz.io](observabilidade.md), com OpenTelemetry quando aplicável. A coleta do UW Vault depende de homologação.

Monitorar:

- Disponibilidade HTTP.
- Disponibilidade HTTPS.
- Validade dos certificados.
- Tempo de resposta.
- Disponibilidade PostgreSQL.
- Conexões PostgreSQL.
- CPU.
- Memória.
- Armazenamento.
- Utilização dos volumes.
- Falhas de autenticação.
- Erros de provisionamento.
- Falhas de sincronização.
- Erros da aplicação.
- Reinicializações de containers.
- Estado dos backups.
- Integridade dos backups.
- Disponibilidade dos endpoints necessários.

Utilizar métricas oficialmente disponíveis.

Não registrar:

- Senhas.
- Senhas mestras.
- Tokens de sessão.
- Chaves privadas.
- Códigos TOTP.
- Conteúdo de notas seguras.
- Conteúdo descriptografado.
- Credenciais de banco de dados.

Não adicionar agentes ou exporters que tenham acesso desnecessário ao conteúdo dos cofres.

## 27. Planos comerciais

Integrar o UW Vault ao sistema de planos existente do Unifique Workspace.

O cofre individual deverá estar associado à conta do usuário.

Avaliar cotas e recursos como:

- Armazenamento de anexos.
- Organizações.
- Coleções compartilhadas.
- Quantidade de membros.
- Recursos empresariais.
- Auditoria.
- Políticas corporativas.

Não limitar artificialmente funcionalidades sem decisão comercial autorizada.

Não definir preços sem autorização.

Não implementar mecanismos de cobrança que violem as licenças aplicáveis.

## 28. Estrutura do repositório

Adaptar a implementação à estrutura existente do Unifique Workspace.

Modelo conceitual:

```text
uw/
    apps/
        uw-vault/
    services/
        unifique-uwvault/
        uw-vault-provisioner/
    infrastructure/
        kubernetes/
            uw-vault/
    docs/
        uwvault.md
```

Não criar todos os diretórios automaticamente.

O arquivo `docs/uwvault.md` deverá ser a documentação central inicial.

Caso seja necessária uma imagem OCI personalizada, utilizar como referência:

```text
ghcr.io/unifique-one/unifique-uwvault
```

Priorizar a imagem upstream quando não houver necessidade de modificações.

Não manter forks desnecessários.

## 29. Engenharia de software

Aplicar os padrões adequados ao projeto:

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

Preservar a linguagem Rust utilizada pelo Vaultwarden.

Não reescrever o Vaultwarden em outra linguagem.

Não alterar componentes criptográficos para atender preferências arquiteturais.

Priorizar simplicidade, segurança e manutenção.

## 30. CI/CD

Planejar pipelines utilizando a infraestrutura CI/CD existente.

Contemplar:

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
- Assinatura de imagens.
- Versionamento.
- Validação de manifests Kubernetes.
- Homologação.
- Rollback.
- Verificação de compatibilidade com clientes.

Monitorar atualizações de segurança do Vaultwarden e dos clientes compatíveis.

Não publicar imagens ou realizar push sem autorização.

## 31. Licenciamento

Analisar obrigatoriamente:

- https://github.com/dani-garcia/vaultwarden
- https://github.com/dani-garcia/vaultwarden/blob/main/LICENSE.txt
- https://github.com/dani-garcia/vaultwarden/wiki
- https://github.com/bitwarden/clients
- https://bitwarden.com/help/

O Vaultwarden utiliza licença AGPL-3.0.

Avaliar as obrigações relacionadas a:

- Uso comercial.
- Modificação de código.
- Distribuição.
- Disponibilização como serviço de rede.
- Disponibilização do código-fonte correspondente.
- Preservação de avisos legais.
- Dependências.
- Marcas.
- Personalização visual.

Documentar separadamente as licenças dos clientes utilizados.

Não presumir que todos os componentes do Bitwarden possuem a mesma licença.

Não remover avisos legais ou contornar restrições comerciais.

Não apresentar o UW Vault como produto oficialmente desenvolvido ou certificado pelo Bitwarden.

## 32. QA e critérios de aceitação

Planejar testes automatizados e testes de homologação.

### Provisionamento

- Criar conta A.
- Criar conta B.
- Provisionar cofres independentes.
- Verificar ausência de contas duplicadas.
- Simular falhas de provisionamento.
- Verificar recuperação idempotente.

### Isolamento

- Criar credenciais no cofre A.
- Criar credenciais no cofre B.
- Confirmar isolamento entre usuários.
- Bloquear acesso cruzado por API.
- Bloquear manipulação de identificadores.
- Validar isolamento de anexos.
- Validar isolamento de sessões.

### Criptografia

- Verificar que senhas mestras não são armazenadas em texto simples.
- Verificar ausência de conteúdo descriptografado no banco.
- Verificar ausência de conteúdo descriptografado nos logs.
- Verificar inicialização criptográfica no cliente.
- Verificar bloqueio e desbloqueio.
- Verificar compatibilidade com clientes homologados.

### Funcionalidades

- Criar credencial.
- Editar credencial.
- Excluir credencial.
- Gerar senha.
- Criar nota segura.
- Criar pasta.
- Importar cofre.
- Exportar cofre.
- Sincronizar dispositivos.
- Configurar MFA.
- Utilizar TOTP.
- Utilizar passkeys, quando suportadas.
- Testar preenchimento automático.

### Infraestrutura

- Testar persistência após reinicialização.
- Testar falha de Pod.
- Testar indisponibilidade PostgreSQL.
- Testar recuperação de conexão.
- Testar backup.
- Testar restauração.
- Testar renovação de certificado.
- Testar limites de recursos.

### Segurança

- Testar brute force.
- Testar enumeração de usuários.
- Testar revogação de sessões.
- Testar acesso administrativo não autorizado.
- Testar vazamento de informações em logs.
- Testar acesso cruzado entre contas.
- Testar exposição indevida de endpoints.

Utilizar exclusivamente contas e credenciais sintéticas de homologação.

Não considerar o UW Vault pronto para produção sem comprovação do isolamento entre cofres.

## 33. Roadmap

[Acompanhar no roadmap do Unifique Workspace](ROADMAP.md#36-uw-vault)

### Fase 1: Discovery

- Auditoria do repositório.
- Auditoria do K3s.
- Análise do Vaultwarden.
- Análise dos clientes compatíveis.
- Validação de licenciamento.
- Definição da arquitetura.

### Fase 2: Foundation

- Vaultwarden.
- PostgreSQL.
- Persistência.
- Ingress.
- TLS.
- Backup.
- Monitoramento inicial.

### Fase 3: Provisioning

- Integração com UW Core.
- Cadastro.
- Ativação.
- Provisionamento automático.
- Ciclo de vida das contas.
- Isolamento.

### Fase 4: Branding

- Identidade visual UW Vault.
- Integração com `/vault`.
- Internacionalização.
- Temas.
- Navegação.
- Experiência do usuário.

### Fase 5: Security

- MFA.
- WebAuthn.
- Passkeys.
- Políticas de segurança.
- Auditoria.
- Testes de isolamento.
- Testes de recuperação.

### Fase 6: Enterprise

- Organizações.
- Coleções.
- Compartilhamento.
- Permissões empresariais.
- Escalabilidade.
- Alta disponibilidade homologada.

### Fase 7: Production

- Homologação final.
- Testes de carga autorizados.
- Recuperação de desastres.
- Documentação operacional.
- Atualizações de segurança.
- Homologação comercial.

## 34. Matriz de decisões

| Componente | Definição | Status inicial |
|---|---|---|
| Produto | UW Vault | Confirmado |
| Motor | Vaultwarden | Confirmado |
| Cofre individual | Um por conta | Confirmado |
| Infraestrutura | K3s | Confirmado |
| Arquitetura | Serviço centralizado | Definido |
| Serviço | unifique-uwvault | Definido |
| Frontend | workspace.unifique.cloud/vault | Definido |
| Backend | vault.unifique.cloud | Proposto |
| PostgreSQL | Persistência | Proposto |
| Namespace | uw-vault | Proposto |
| Provisionamento automático | UW Core | Homologação pendente |
| SSO | Integração com Workspace | Homologação pendente |
| Personalização | Identidade visual UW | Homologação pendente |
| Backup externo | Dell ECS S3 | Homologação pendente |
| Monitoramento | Logz.io | Definido, integração pendente |
| Organizações compartilhadas | Recursos nativos | Expansão opcional |
| OpenBao | Fora do escopo | Descartado |
| HashiCorp Vault | Fora do escopo | Descartado |
| Infisical | Fora do escopo | Descartado |
| Criptografia própria | Proibida | Confirmado |

Atualizar a matriz somente mediante decisões autorizadas e evidências técnicas.

## 35. Restrições operacionais

A tarefa inicial consiste exclusivamente na análise e criação ou atualização de `docs/uwvault.md`.

Não realizar implantação.

Não criar apontamentos DNS.

Não instalar dependências.

Não executar kubectl apply.

Não executar kubectl delete.

Não executar kubectl patch.

Não executar helm install ou upgrade.

Não alterar bancos de dados.

Não acessar valores de Secrets.

Não acessar cofres de usuários reais.

Não reiniciar serviços.

Não modificar configurações de autenticação.

Não alterar mecanismos criptográficos.

Não publicar imagens OCI.

Não realizar commits ou push sem autorização.

Caso seja necessário modificar outros arquivos, apresentar previamente a justificativa.

## 36. Entrega final

Criar ou atualizar:

`docs/uwvault.md`

O documento deverá conter:

- Sumário navegável.
- Objetivo.
- Arquitetura.
- Diagramas Mermaid.
- Stack tecnológica.
- Repositórios oficiais.
- Provisionamento individual.
- Autenticação.
- Criptografia.
- Isolamento.
- Identidade visual.
- Infraestrutura K3s.
- PostgreSQL.
- Armazenamento.
- Backup.
- Segurança.
- LGPD.
- Observabilidade.
- Licenciamento.
- CI/CD.
- Roadmap.
- QA.
- Matriz de decisões.
- Riscos.
- Dependências.
- Pendências.
- Referências oficiais.

Ao finalizar, apresentar:

1. Arquivo criado ou atualizado.
2. Arquitetura identificada.
3. Decisões confirmadas.
4. Funcionalidades nativas identificadas.
5. Integrações pendentes.
6. Limitações encontradas.
7. Riscos de segurança.
8. Obrigações de licenciamento.
9. Próxima etapa recomendada.

## 37. Resultado esperado

Transformar o UW Vault em um gerenciador de senhas privado, seguro e integrado ao Unifique Workspace.

Cada cliente deverá possuir seu próprio cofre digital.

Uma infraestrutura centralizada deverá atender múltiplas contas, preservando o isolamento lógico e criptográfico.

O Vaultwarden será o único motor do produto.

O UW Vault será a identidade comercial.

O K3s será a plataforma de execução.

O PostgreSQL será a tecnologia proposta para persistência.

A Unifique administrará a infraestrutura, sem possuir acesso automático ao conteúdo descriptografado dos cofres pessoais.

Inicie pela análise do ambiente existente e pela criação da documentação oficial em `docs/uwvault.md`.

Não inicie a implantação sem autorização.

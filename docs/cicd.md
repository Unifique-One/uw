# UNIFIQUE WORKSPACE | CI/CD, GITHUB ACTIONS E RELEASE MANAGEMENT

## 1. Objetivo principal

Analisar, corrigir, implementar e evoluir a arquitetura de CI/CD do Unifique Workspace, utilizando GitHub Actions como plataforma central de integração e entrega contínua.

Aproveitar integralmente a estrutura existente do RDK-Kube, evitando reconstruir componentes que já estejam implementados e funcionais.

Estabelecer um processo profissional de desenvolvimento, testes, segurança, publicação de imagens OCI, gerenciamento de versões, releases, implantação e recuperação de falhas.

## 2. Identificação do projeto

| Componente | Definição |
|---|---|
| Empresa | Unifique |
| Plataforma | Unifique Workspace |
| Portal | https://workspace.unifique.cloud |
| Código-fonte | https://github.com/Unifique-One/uw |
| Infraestrutura e CI/CD | https://github.com/rsdenck/rdk-kube |
| Releases | https://github.com/rsdenck/rdk-kube/releases |
| Orquestração | Kubernetes K3s |
| CI/CD | GitHub Actions |
| Container Registry | GitHub Container Registry |
| Observabilidade | Logz.io |
| Versionamento | Semantic Versioning |
| Gerenciamento de manifests | Kustomize |
| Documentação principal | docs/ci-cd.md |

## 3. Regras fundamentais

- Utilizar GitHub Actions como plataforma principal de CI/CD.
- Utilizar GHCR como registro de imagens OCI.
- Utilizar o cluster K3s existente.
- Preservar a arquitetura atual do Unifique Workspace.
- Aproveitar os workflows existentes no RDK-Kube.
- Não utilizar Jenkins.
- Não utilizar Docker Swarm.
- Não utilizar GitLab CI.
- Não utilizar Zabbix.
- Utilizar exclusivamente Logz.io como destino de observabilidade.
- Não introduzir Grafana, Loki ou Prometheus como plataformas adicionais obrigatórias.
- Não expor a API Kubernetes publicamente.
- Não utilizar credenciais administrativas em workflows.
- Não armazenar senhas, tokens ou chaves privadas no Git.
- Não utilizar imagens com tag latest em produção.
- Não publicar imagens corporativas em contas pessoais.
- Não publicar informações internas em releases públicas.
- Não modificar configurações de rede, DNS ou NSX-T sem autorização.
- Não realizar implantação em produção sem aprovação.
- Não utilizar travessões nas documentações.
- Utilizar linguagem humana, técnica e profissional.
- Não apresentar funcionalidades não testadas como operacionais.
- Não criar infraestrutura desnecessária.

## 4. Análise inicial obrigatória

Antes de modificar qualquer arquivo, analisar:

### Repositório Unifique-One/uw

- AGENTS.md.
- Estrutura de diretórios.
- Frontend.
- Backend.
- Aplicativos existentes.
- Dockerfiles e Containerfiles.
- Dependências.
- Testes existentes.
- Scripts de build.
- Workflows GitHub Actions.
- Configurações de autenticação.
- Estratégia de versionamento.
- Integrações entre serviços.
- Configurações de ambiente.
- Documentações técnicas.

### Repositório rsdenck/rdk-kube

Analisar integralmente:

```text
.github/workflows/ci.yaml
.github/workflows/release.yaml
.github/workflows/deploy.yaml

README.md
CHANGELOG.md
Makefile
versions.yaml

apps/
cluster/
namespaces/
network/
scripts/
docs/
```

Analisar especialmente:

```text
docs/ci-cd.md
docs/releases.md
docs/architecture.md
docs/backup.md
docs/rollback.md

scripts/cluster-apply.sh
scripts/distribute-images.sh
scripts/verify-cluster.sh
scripts/validate-all.sh
scripts/check-versions.sh
scripts/release.sh
scripts/lib/common.sh
```

Identificar quais componentes estão funcionais, parcialmente implementados, desativados ou pendentes.

Não presumir que a documentação representa fielmente o estado operacional.

## 5. Auditoria do cluster K3s

Realizar inicialmente apenas operações de leitura.

Validar:

- Versão real do Kubernetes.
- Versão real do K3s.
- Control planes.
- Workers.
- Estado do etcd.
- Quorum.
- Namespaces.
- Deployments.
- StatefulSets.
- DaemonSets.
- Services.
- Ingress.
- StorageClasses.
- PersistentVolumes.
- PersistentVolumeClaims.
- Traefik.
- kube-vip.
- cert-manager.
- CoreDNS.
- Container runtime.
- Capacidade computacional.
- Disponibilidade dos workloads.
- Políticas de rede.
- Configurações de RBAC.
- Configuração de acesso ao GHCR.
- Configuração existente do Logz.io.

Comandos iniciais permitidos:

```bash
kubectl version
kubectl cluster-info
kubectl get nodes -o wide
kubectl get namespaces
kubectl get deployments -A
kubectl get statefulsets -A
kubectl get daemonsets -A
kubectl get pods -A
kubectl get services -A
kubectl get ingress -A
kubectl get storageclass
kubectl get pv
kubectl get pvc -A
kubectl get events -A
```

Não extrair valores de Secrets.

Não modificar o cluster durante a auditoria.

## 6. Segurança dos repositórios

O repositório RDK-Kube encontra-se publicamente acessível na análise inicial.

Antes de publicar novos manifests, releases ou artefatos, avaliar:

- Informações internas da Unifique.
- Endereços IP.
- Topologia de rede.
- Inventário de servidores.
- Regras de firewall.
- Configurações NSX-T.
- Configurações de infraestrutura.
- Identificadores internos.
- Histórico Git.
- Logs de workflows.
- Artefatos de releases.
- Permissões dos colaboradores.

Recomendar a transferência ou criação de um repositório corporativo privado:

```text
Unifique-One/rdk-kube
```

Essa transferência depende de autorização formal.

Não alterar a visibilidade, propriedade ou localização do repositório automaticamente.

Não habilitar runners corporativos em repositórios públicos.

## 7. Arquitetura de CI/CD

Separar responsabilidades entre código-fonte e infraestrutura.

```mermaid
flowchart TD
    DEV[Desenvolvimento]
    PR[Pull Request]
    CI[GitHub Actions CI]
    TEST[Testes e validacoes]
    SEC[Security Gates]
    BUILD[Build OCI]
    REG[GHCR]
    INFRA[RDK-Kube]
    RELEASE[GitHub Release]
    STAGING[Homologacao]
    APPROVAL[Aprovacao]
    PROD[K3s Producao]
    VERIFY[Health Checks]
    LOGZ[Logz.io]
    ROLLBACK[Rollback controlado]

    DEV --> PR
    PR --> CI
    CI --> TEST
    TEST --> SEC
    SEC --> BUILD
    BUILD --> REG
    REG --> INFRA
    INFRA --> RELEASE
    RELEASE --> STAGING
    STAGING --> APPROVAL
    APPROVAL --> PROD
    PROD --> VERIFY
    VERIFY --> LOGZ
    VERIFY -->|Falha| ROLLBACK
```

O repositório de aplicação será responsável por construir e testar o software.

O repositório de infraestrutura será responsável por declarar, versionar e implantar o estado desejado do cluster.

## 8. Responsabilidades do Unifique-One/uw

Implementar ou evoluir:

- Testes unitários.
- Testes de integração.
- Testes E2E.
- Lint.
- Formatação.
- Validação TypeScript.
- Validação Go.
- Validação de scripts Bash.
- Build de frontend.
- Build de backend.
- Build dos serviços independentes.
- Build OCI.
- Análise de vulnerabilidades.
- Análise de dependências.
- Secret scanning.
- SBOM.
- Assinatura de imagens.
- Publicação no GHCR.
- Registro dos digests.
- Geração de metadados de build.
- Notificação de novas versões ao repositório de infraestrutura.

Não conceder acesso administrativo ao K3s para workflows de aplicação.

## 9. Responsabilidades do RDK-Kube

O RDK-Kube deverá controlar:

- Manifests Kubernetes.
- Namespaces.
- Deployments.
- StatefulSets.
- Services.
- Ingress.
- ConfigMaps.
- Referências a Secrets.
- NetworkPolicies.
- RBAC.
- ResourceQuotas.
- LimitRanges.
- Kustomize.
- Versões das aplicações.
- Digests das imagens.
- Releases.
- Homologação.
- Deploy em produção.
- Verificações de saúde.
- Rollback.
- Auditoria.
- Detecção de drift.
- Runbooks operacionais.

Não armazenar código-fonte das aplicações nesse repositório.

## 10. GitHub Container Registry

Utilizar o namespace corporativo:

```text
ghcr.io/unifique-one/
```

Imagens próprias propostas:

```text
ghcr.io/unifique-one/unifique-frontend
ghcr.io/unifique-one/unifique-backend
ghcr.io/unifique-one/unifique-uwmail
ghcr.io/unifique-one/unifique-uwweb
ghcr.io/unifique-one/unifique-uwmeet
ghcr.io/unifique-one/unifique-uwautomate
ghcr.io/unifique-one/unifique-uwai
ghcr.io/unifique-one/unifique-uwvault
ghcr.io/unifique-one/unifique-uwsign
ghcr.io/unifique-one/unifique-uwwhiteboard
```

Esses nomes representam uma proposta de organização.

Não criar imagens personalizadas para serviços que possam utilizar imagens oficiais homologadas sem modificações.

Validar:

- Permissões da organização.
- Visibilidade dos packages.
- Políticas de acesso.
- Autenticação.
- Retenção.
- Limpeza de versões antigas.
- Limites.
- Custos.
- Licenciamento das imagens redistribuídas.

Utilizar packages privados por padrão para código corporativo.

## 11. Versionamento independente

Cada aplicativo deverá possuir seu próprio ciclo de versões.

Exemplo conceitual:

```text
Unifique Workspace: v0.5.0

Frontend:           v0.5.2
Backend:            v0.4.1
UW Mail:            v0.2.0
UW Meet:            v0.3.1
UW Automate:        v0.1.0
UW AI:              v0.1.0
UW Vault:           v0.1.0
UW Sign:            v0.1.0
UW Whiteboard:      v0.2.1
```

Os números acima são exemplos, não versões operacionais confirmadas.

Utilizar Semantic Versioning:

```text
MAJOR.MINOR.PATCH
```

Cada release da plataforma deverá representar uma composição homologada de versões independentes.

Não reconstruir todos os aplicativos quando somente um deles sofrer alterações.

## 12. Imagens imutáveis

Utilizar tags rastreáveis:

```text
v0.2.0
sha-<commit>
```

Em produção, referenciar imagens por digest:

```text
ghcr.io/unifique-one/unifique-frontend@sha256:<digest>
```

Não utilizar digests fictícios em manifests operacionais.

Registrar:

- Versão.
- Commit Git.
- Digest OCI.
- Repositório de origem.
- Workflow de origem.
- Identificador do build.
- Data do build.
- SBOM.
- Assinatura.
- Resultado dos testes.
- Resultado da análise de segurança.

A imagem homologada deverá ser exatamente a mesma imagem promovida para produção.

Não reconstruir a imagem durante a promoção.

## 13. Fonte única de verdade

Preservar o arquivo:

```text
versions.yaml
```

Evoluir seu schema conforme necessidade.

Modelo conceitual:

```yaml
release:
  current: v0.2.0
  scheme: semver

apps:
  unifique-frontend:
    version: v0.2.0
    image: ghcr.io/unifique-one/unifique-frontend
    digest: "<digest-validado>"
    replicas: 2

  unifique-backend:
    version: v0.1.1
    image: ghcr.io/unifique-one/unifique-backend
    digest: "<digest-validado>"
    replicas: 2
```

Adaptar ao schema existente.

Não inserir versões ou digests fictícios no ambiente operacional.

Garantir consistência entre:

- versions.yaml.
- Kustomize.
- Manifests.
- GHCR.
- CHANGELOG.md.
- GitHub Releases.
- Estado efetivamente implantado.

Não manter múltiplas fontes de verdade conflitantes.

## 14. Workflows de CI

Preservar e evoluir o workflow existente:

```text
.github/workflows/ci.yaml
```

Executar em:

- Pull requests.
- Pushes autorizados.
- Alterações em manifests.
- Alterações em scripts.
- Alterações em código-fonte.
- Alterações em dependências.
- Alterações em workflows.

Utilizar runners hospedados pelo GitHub para validações de código não confiável.

Gates obrigatórios:

| Gate | Ferramenta proposta |
|---|---|
| YAML | yamllint |
| Bash | ShellCheck |
| Kubernetes | Kubeconform |
| Manifests | Kustomize |
| Secrets | Gitleaks |
| Workflows | actionlint |
| Vulnerabilidades | Trivy |
| Go | go test e ferramentas existentes |
| TypeScript | ESLint e ferramentas existentes |
| Dependências | Auditoria específica da linguagem |
| E2E | Playwright, quando compatível |
| Licenciamento | Ferramenta homologada |

Validar a versão Kubernetes efetivamente instalada antes de selecionar schemas.

Não ignorar silenciosamente CRDs sem schema.

Registrar recursos que exigem validação complementar.

## 15. Compatibilidade Git SHA-256

O RDK-Kube possui um mecanismo de checkout manual associado à compatibilidade com o formato Git SHA-256.

Antes de substituir esse mecanismo:

- Verificar o formato de objetos do repositório.
- Verificar a versão Git do runner.
- Validar compatibilidade do actions/checkout.
- Validar checkout de branches.
- Validar checkout de tags.
- Validar pull requests.
- Validar shallow clone.
- Validar referências de commits.

Não presumir compatibilidade.

Não armazenar tokens permanentemente na URL do remote.

Evitar interpolar entradas não confiáveis diretamente em scripts shell.

Utilizar variáveis de ambiente, validação de argumentos e quoting seguro.

## 16. Build seletivo de aplicações

Identificar quais aplicativos foram modificados em cada commit ou pull request.

Considerar:

- Arquivos alterados.
- Dependências compartilhadas.
- Bibliotecas internas.
- Lockfiles.
- Dockerfiles.
- Configurações de build.
- Componentes comuns.
- Alterações de contratos de API.

Utilizar uma matriz dinâmica de build quando compatível com a estrutura existente.

Exemplo conceitual:

```text
Alteracao UW Whiteboard
    |
    +-- Testar UW Whiteboard
    +-- Testar dependencias afetadas
    +-- Build da imagem correspondente
    +-- Security scanning
    +-- Publicar imagem
    +-- Atualizar manifesto via PR
```

Não reconstruir UW Mail, UW Meet ou UW AI sem necessidade.

## 17. Segurança da cadeia de software

Implementar progressivamente:

- SAST.
- SCA.
- Secret scanning.
- Container scanning.
- SBOM em SPDX ou CycloneDX.
- Assinatura de imagens com Cosign.
- Provenance.
- Attestations.
- Verificação de integridade.
- Dependências fixadas.
- Actions fixadas por SHA completo.
- Imagens base homologadas.
- Build multi-stage.
- Containers sem root, quando compatível.
- Controle de permissões.
- Revisão de licenças.

Projetos de referência:

```text
https://github.com/aquasecurity/trivy
https://github.com/anchore/syft
https://github.com/sigstore/cosign
https://github.com/gitleaks/gitleaks
https://github.com/rhysd/actionlint
https://github.com/yannh/kubeconform
https://github.com/kubernetes-sigs/kustomize
```

Não instalar ferramentas redundantes sem justificativa.

Definir política de bloqueio para vulnerabilidades críticas e altas, considerando exceções formalmente aprovadas.

## 18. Publicação de imagens OCI

Criar ou evoluir workflows responsáveis por:

1. Checkout do código autorizado.
2. Instalação das dependências fixadas.
3. Execução dos testes.
4. Build da imagem.
5. Análise de segurança.
6. Geração de SBOM.
7. Autenticação no GHCR.
8. Publicação.
9. Captura do digest.
10. Assinatura e attestations.
11. Registro dos resultados.
12. Preparação da atualização de infraestrutura.

Utilizar permissões mínimas do GITHUB_TOKEN.

Permissões de escrita em packages somente nos jobs autorizados a publicar.

Não publicar imagens a partir de pull requests não confiáveis.

Não disponibilizar credenciais de publicação em workflows de terceiros.

## 19. Comunicação entre repositórios

Após publicação de uma imagem homologada, gerar uma proposta de atualização no repositório de infraestrutura.

Fluxo:

```text
Unifique-One/uw
    |
Imagem publicada no GHCR
    |
Digest validado
    |
GitHub App corporativo
    |
Pull Request no RDK-Kube
    |
Atualizacao de versions.yaml
    |
Validacao dos manifests
    |
Revisao e aprovacao
```

Preferir GitHub App com permissões específicas e tokens temporários.

Não utilizar PAT administrativo de longa duração como primeira opção.

Não conceder acesso irrestrito à organização.

Não utilizar tokens pessoais do desenvolvedor para automação corporativa permanente.

Não realizar merge automático sem os gates obrigatórios.

## 20. GitHub Releases

Preservar e evoluir:

```text
.github/workflows/release.yaml
```

A release deverá ser gerada a partir de um commit aprovado.

Validar:

- Tag semântica.
- Commit de origem.
- Consistência de versões.
- CHANGELOG.
- Existência das imagens no GHCR.
- Digests.
- Assinaturas.
- SBOM.
- Resultado do CI.
- Manifests renderizados.
- Compatibilidade Kubernetes.

Artefatos propostos:

```text
release-vX.Y.Z.json
versions-vX.Y.Z.yaml
apps-vX.Y.Z.yaml
namespaces-vX.Y.Z.yaml
images-vX.Y.Z.json
CHANGELOG.md
SHA256SUMS
```

Adicionar SBOMs e relatórios de segurança conforme necessidade.

Não publicar manifests contendo informações corporativas sensíveis em releases públicas.

Não publicar Secrets.

Não incluir credenciais em artefatos.

Não criar release caso algum gate obrigatório falhe.

## 21. Ambientes

Definir ambientes GitHub:

```text
development
staging
production
```

### Development

- Validação de desenvolvimento.
- Testes automatizados.
- Imagens temporárias.
- Sem acesso à produção.

### Staging

- Deploy automatizado após aprovação do código.
- Testes de integração.
- Testes E2E.
- Testes de autenticação.
- Testes de persistência.
- Testes de isolamento.
- Smoke tests.

### Production

- Imagens previamente homologadas.
- Aprovação obrigatória.
- Branches e tags autorizadas.
- Permissões restritas.
- Controle de concorrência.
- Verificação de saúde.
- Rollback controlado.

Validar os recursos de proteção disponíveis no plano GitHub utilizado.

Não presumir a existência de um cluster de staging.

Caso necessário, propor namespaces separados, respeitando o isolamento de rede, credenciais, dados e recursos.

## 22. GitHub Actions Runner

Separar runners de CI e CD.

```text
GitHub Actions
    |
    +-- GitHub-hosted runner
    |   +-- CI
    |   +-- Testes
    |   +-- Security scanning
    |   +-- Build OCI
    |   +-- Publicacao GHCR
    |
    +-- Self-hosted runner privado
        +-- Validacao de deploy
        +-- Deploy K3s
        +-- Health checks
        +-- Rollback autorizado
```

Avaliar o bastion APP-RHEL existente.

Preferir um runner dedicado, isolado e efêmero.

Avaliar Actions Runner Controller somente se houver necessidade de escalabilidade e maturidade operacional.

Repositório:

https://github.com/actions/actions-runner-controller

Requisitos:

- Usuário de serviço dedicado.
- Sem acesso root desnecessário.
- Sem acesso administrativo irrestrito.
- Sem execução de pull requests públicos.
- Sem acesso ao Docker socket do host.
- Sem armazenamento permanente de tokens.
- Runner group restrito.
- Labels específicas.
- Comunicação de saída HTTPS.
- Acesso limitado à API privada Kubernetes.
- Logs auditáveis.
- Limpeza após execução.
- Atualizações controladas.

Não instalar o runner antes de validar a segurança do repositório e obter autorização.

## 23. RBAC Kubernetes

Criar uma proposta de identidade exclusiva para deploy.

Não utilizar o kubeconfig administrativo do K3s.

Definir permissões por namespace e recurso.

Contemplar:

- ServiceAccount.
- Role.
- RoleBinding.
- Tokens temporários.
- Revogação.
- Rotação.
- Auditoria.
- Princípio do menor privilégio.

O pipeline de aplicações não deverá possuir permissões para:

- Ler valores de Secrets indiscriminadamente.
- Modificar RBAC.
- Alterar control planes.
- Alterar etcd.
- Modificar namespaces de sistema.
- Alterar políticas globais.
- Alterar configurações de rede.
- Administrar o cluster integralmente.

Separar alterações de infraestrutura crítica das implantações rotineiras de aplicações.

## 24. Deploy automatizado

Preservar e evoluir:

```text
.github/workflows/deploy.yaml
```

O deploy deverá receber uma release imutável e validada.

Fluxo esperado:

```text
Release aprovada
    |
Validar artefatos
    |
Validar checksums
    |
Validar assinatura
    |
Validar digests
    |
Verificar cluster
    |
Renderizar manifests
    |
Server-side dry-run
    |
Kubectl diff
    |
Aprovacao
    |
Aplicar manifests
    |
Acompanhar rollout
    |
Smoke tests
    |
Registrar resultado
```

Utilizar Kustomize conforme estrutura existente.

Não implantar diretamente a branch main sem uma referência imutável.

Não habilitar workflow_run indiscriminadamente.

Validar origem, conclusão bem-sucedida, commit e integridade dos artefatos antes de qualquer workflow privilegiado.

Não executar código proveniente de workflows não confiáveis no runner de produção.

## 25. Controle de concorrência

Evitar múltiplos deployments simultâneos no mesmo ambiente.

Utilizar concurrency groups.

Separar:

```text
uw-development
uw-staging
uw-production
```

Não cancelar automaticamente uma implantação de produção em andamento.

Registrar:

- Release em execução.
- Ambiente.
- Workloads afetados.
- Responsável pela aprovação.
- Horário de início.
- Horário de conclusão.
- Resultado.

## 26. Estratégia de atualização

Utilizar inicialmente RollingUpdate para workloads compatíveis.

Validar:

- Readiness probes.
- Liveness probes.
- Startup probes.
- Termination grace period.
- PodDisruptionBudget.
- Número de réplicas.
- Capacidade disponível.
- Afinidade.
- Distribuição entre workers.
- Requests.
- Limits.

Não prometer zero downtime para aplicações com uma única réplica, armazenamento local ou sessões não migráveis.

Avaliar posteriormente:

- Blue-Green Deployment.
- Canary Deployment.
- Argo Rollouts.

Não instalar Argo Rollouts sem necessidade comprovada.

## 27. Persistência e migrações

Antes de atualizar serviços com estado persistente:

- Identificar dependências PostgreSQL.
- Identificar volumes persistentes.
- Identificar armazenamento ECS S3.
- Validar compatibilidade de schemas.
- Validar migrações.
- Validar backups.
- Validar restauração.
- Avaliar compatibilidade entre versões.
- Identificar operações irreversíveis.

Utilizar estratégias de migração compatíveis com atualizações progressivas quando possível.

Não executar migrações destrutivas automaticamente.

Não presumir que rollback de imagem também reverte o banco de dados.

Não remover volumes persistentes durante rollback.

## 28. Health checks

Corrigir e evoluir:

```text
scripts/verify-cluster.sh
```

Verificar:

- Nodes Ready.
- Pods Ready.
- Deployments disponíveis.
- StatefulSets disponíveis.
- Endpoints.
- Services.
- Ingress.
- Certificados TLS.
- APIs.
- Autenticação.
- Persistência.
- WebSockets.
- Disponibilidade dos serviços afetados.

Correções obrigatórias:

- Remover verificações HTTPS que desabilitam a validação TLS.
- Não imprimir valores extraídos de Secrets.
- Não confundir existência de Secret TLS com validade do certificado.
- Não utilizar correspondências HTTP ambíguas.
- Não considerar respostas 404 como sucesso sem justificativa específica.
- Consolidar falhas corretamente.
- Retornar exit codes consistentes.
- Utilizar timeouts.
- Validar a quantidade esperada de réplicas dinamicamente.
- Evitar valores fixos incompatíveis com escalabilidade.

Executar testes específicos para cada aplicação.

## 29. Rollback

Implementar rollback baseado na última release saudável.

```text
Release anterior: v0.2.0
Release nova:     v0.3.0

Deploy v0.3.0
    |
Health check falhou
    |
Identificar workloads alterados
    |
Validar compatibilidade de rollback
    |
Restaurar estado anterior
    |
Validar novamente
    |
Registrar incidente
```

Não executar rollout undo indiscriminadamente em todos os aplicativos.

Não reverter serviços que não participaram da implantação.

Preservar:

- Digests anteriores.
- Manifests anteriores.
- Configurações anteriores.
- Versões.
- Metadados da release.
- Evidências de homologação.

Quando houver migrações incompatíveis ou operações irreversíveis, interromper o rollback automático e solicitar intervenção autorizada.

Criar runbook específico para recuperação de falhas.

## 30. Distribuição de imagens

O modelo existente utiliza build local, Podman, SCP e importação de imagens nos nós K3s.

Planejar sua substituição progressiva pelo GHCR.

```text
Modelo atual:

Build local
    |
Podman save
    |
SCP
    |
Importacao nos nodes

Modelo pretendido:

GitHub Actions
    |
Build OCI
    |
GHCR
    |
K3s image pull
```

Não remover o mecanismo atual antes de homologar o novo fluxo.

Validar:

- Conectividade dos workers com GHCR.
- Resolução DNS.
- TLS.
- Autenticação.
- Permissões dos packages.
- ImagePullSecrets.
- Política de pull.
- Disponibilidade.
- Cache.
- Recuperação em caso de indisponibilidade do registry.

Manter procedimento de contingência documentado.

## 31. Observabilidade exclusivamente com Logz.io

Plataforma:

https://logz.io/

Utilizar o Logz.io como destino exclusivo de observabilidade.

Não instalar Zabbix.

Não introduzir plataformas paralelas de observabilidade.

Avaliar a reutilização de OpenTelemetry Collector existente.

Coletar, conforme recursos contratados:

- Logs.
- Métricas.
- Traces.
- Eventos de deployment.
- Eventos de rollback.
- Falhas de autenticação.
- Falhas de autorização.
- Falhas de build.
- Falhas de aplicação.
- Reinicializações.
- Latência.
- Disponibilidade.
- Erros HTTP.
- Consumo de recursos.
- Eventos Kubernetes.

Adicionar metadados padronizados:

```text
service.name
service.version
deployment.environment.name
k8s.namespace.name
k8s.deployment.name
container.image.name
container.image.tag
```

Adicionar identificadores de release e commit mediante convenção documentada.

Não encaminhar:

- Tokens.
- Senhas.
- Cookies.
- Credenciais S3.
- Kubeconfigs.
- Chaves privadas.
- Conteúdo privado de clientes.
- Documentos.
- Dados pessoais desnecessários.

Validar retenção, custos, região, segurança e LGPD.

Não gerar custos adicionais sem autorização.

## 32. Métricas de engenharia

Acompanhar indicadores DORA:

- Deployment Frequency.
- Lead Time for Changes.
- Change Failure Rate.
- Failed Deployment Recovery Time.

Acompanhar também:

- Tempo de CI.
- Tempo de build.
- Tempo de deploy.
- Taxa de sucesso.
- Falhas por aplicação.
- Quantidade de rollbacks.
- Tempo de recuperação.
- Vulnerabilidades abertas.
- Imagens desatualizadas.
- Drift.
- Consumo de runners.

Utilizar GitHub Actions para registros operacionais do pipeline.

Encaminhar telemetria autorizada ao Logz.io.

Não estabelecer metas numéricas sem medir a linha de base.

## 33. GitOps

Avaliar GitOps como evolução futura.

Projetos candidatos:

```text
https://github.com/argoproj/argo-cd
https://github.com/fluxcd/flux2
```

Na primeira fase, utilizar GitHub Actions e Kustomize existentes.

Não instalar Argo CD e Flux simultaneamente.

Não introduzir um controlador GitOps sem definir claramente a responsabilidade pela reconciliação.

Caso GitOps seja aprovado futuramente:

- GitHub Actions continua responsável por CI e publicação OCI.
- RDK-Kube continua responsável pelo estado desejado.
- O controlador GitOps passa a reconciliar o cluster.
- Evitar concorrência entre kubectl apply e reconciliação GitOps.

## 34. Detecção de drift

Implementar workflow periódico de leitura, quando autorizado.

Comparar:

- Imagens declaradas.
- Imagens implantadas.
- Digests.
- Réplicas.
- Deployments.
- Configurações autorizadas.
- Manifests.
- Versões.

Ignorar campos dinâmicos gerenciados pelo Kubernetes.

Não comparar ou exportar valores de Secrets.

Gerar relatório de divergências.

Não corrigir automaticamente alterações de produção sem política aprovada.

## 35. Proteção de branches

Avaliar GitHub Rulesets e branch protection.

Configuração pretendida:

- Pull request obrigatório.
- Revisão obrigatória.
- CI obrigatório.
- CODEOWNERS.
- Bloqueio de force push.
- Bloqueio de exclusão.
- Proteção de tags.
- Revisão de alterações em workflows.
- Revisão de manifests críticos.
- Revisão de alterações de segurança.
- Restrição de publicação de releases.

Separar responsáveis por aplicação, infraestrutura e segurança.

Não permitir que um workflow contorne as proteções da organização.

## 36. Estrutura de workflows

Adaptar à estrutura existente.

### Unifique-One/uw

```text
.github/
    workflows/
        ci.yaml
        security.yaml
        build.yaml
        publish.yaml
        reusable-build.yaml
        reusable-test.yaml
```

### RDK-Kube

```text
.github/
    workflows/
        ci.yaml
        release.yaml
        deploy.yaml
        rollback.yaml
        drift.yaml
        reusable-deploy.yaml
```

Não criar todos os workflows automaticamente.

Preservar os existentes e adicionar somente aqueles cuja necessidade seja comprovada.

Utilizar workflows reutilizáveis para evitar duplicação.

## 37. Estrutura de ambientes Kubernetes

Avaliar overlays Kustomize.

Modelo conceitual:

```text
rdk-kube/
    apps/
        unifique-frontend/
        unifique-backend/
        unifique-uwmail/
        unifique-uwmeet/
        unifique-uwautomate/
        unifique-uwai/
        unifique-uwvault/
        unifique-uwsign/
        unifique-uwwhiteboard/

    environments/
        development/
        staging/
        production/

    cluster/
    namespaces/
    network/
    scripts/
    docs/

    versions.yaml
    CHANGELOG.md
    Makefile
```

Adaptar ao padrão real do repositório.

Não mover manifests existentes sem avaliar referências e impacto.

Não criar namespaces para aplicativos ainda não implementados.

## 38. Engenharia de software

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
- DevSecOps.
- GitOps.
- Infrastructure as Code.
- Test-Driven Development.
- Continuous Integration.
- Continuous Delivery.

Utilizar Bash para automações operacionais quando adequado.

Aplicar:

- Funções reutilizáveis.
- Arrays.
- Validação de argumentos.
- Manipulação segura de strings.
- Controle de processos.
- Tratamento de sinais com trap.
- Diretórios temporários seguros.
- Exit codes.
- Timeouts.
- Logging estruturado.
- Tratamento de erros.
- Idempotência.

Utilizar awk, sed, grep, jq e yq conforme necessidade.

Evitar complexidade desnecessária.

## 39. QA do pipeline

Validar os seguintes cenários em ambiente autorizado:

### CI

- Pull request válido.
- Pull request inválido.
- Manifest inválido.
- Script Bash inválido.
- Vulnerabilidade bloqueante.
- Segredo fictício detectado.
- Dependência incompatível.
- Falha de testes.
- Build seletivo.

### Release

- Tag válida.
- Tag inválida.
- Versão divergente.
- Imagem inexistente.
- Digest divergente.
- Assinatura inválida.
- Artefato corrompido.
- Falha de publicação.

### Deploy

- Deploy em staging.
- Deploy sem aprovação.
- Deploy aprovado.
- Falha de autenticação.
- Falha de pull de imagem.
- Falha de readiness.
- Timeout.
- Concorrência.
- Falha parcial.
- Indisponibilidade do runner.

### Rollback

- Falha de frontend.
- Falha de backend.
- Falha de serviço independente.
- Recuperação da imagem anterior.
- Recuperação de manifests.
- Migração incompatível.
- Falha durante rollback.

### Segurança

- Acesso não autorizado.
- Pull request malicioso.
- Tentativa de leitura de Secrets.
- Tentativa de acesso a namespaces não autorizados.
- Tentativa de alteração de workflows privilegiados.
- Tentativa de publicação sem permissão.
- Ausência de dados sensíveis nos logs.

Não executar testes destrutivos em produção.

## 40. Correções prioritárias identificadas

Revalidar os problemas encontrados na análise inicial do RDK-Kube.

| Prioridade | Correção |
|---|---|
| P0 | Avaliar exposição pública de informações corporativas |
| P0 | Impedir impressão de valores sensíveis no verify-cluster.sh |
| P0 | Impedir runners privilegiados em repositórios públicos |
| P0 | Eliminar credenciais administrativas desnecessárias |
| P1 | Corrigir validação TLS |
| P1 | Corrigir tratamento de erros nos scripts |
| P1 | Corrigir rollback indiscriminado |
| P1 | Validar compatibilidade Git SHA-256 |
| P1 | Alinhar schemas Kubeconform à versão Kubernetes real |
| P1 | Implementar publicação GHCR |
| P1 | Implementar referências por digest |
| P1 | Implementar proteção de ambientes |
| P2 | Implementar build seletivo |
| P2 | Implementar SBOM e assinatura |
| P2 | Implementar homologação |
| P2 | Integrar eventos de deploy ao Logz.io |
| P3 | Implementar detecção de drift |
| P3 | Avaliar GitOps |

Não assumir que todos os problemas continuam presentes.

Confirmar cada ocorrência no código atual.

## 41. Roadmap

### Fase 1: Discovery

- Auditoria dos repositórios.
- Auditoria do cluster.
- Inventário.
- Segurança.
- Relatório de diagnóstico.

### Fase 2: Pipeline Foundation

- Correção dos scripts.
- Correção dos workflows.
- Validação dos manifests.
- Proteção de branches.
- Testes automatizados.

### Fase 3: OCI Registry

- Build seletivo.
- GHCR.
- Digests.
- SBOM.
- Assinaturas.
- Provenance.

### Fase 4: Release Management

- Versionamento independente.
- Releases da plataforma.
- CHANGELOG.
- Artefatos.
- Checksums.
- Comunicação entre repositórios.

### Fase 5: Continuous Delivery

- Runner privado.
- RBAC.
- Homologação.
- Deploy aprovado.
- Health checks.
- Rollback.

### Fase 6: Production Readiness

- Segurança.
- Backup.
- Recuperação.
- Testes de isolamento.
- Logz.io.
- Documentação.
- Aprovação operacional.

### Fase 7: Continuous Improvement

- Métricas DORA.
- Drift.
- Otimização de builds.
- Redução de custos.
- Avaliação GitOps.
- Avaliação de progressive delivery.

## 42. Documentação

Criar ou atualizar, conforme necessidade:

```text
docs/ci-cd.md
docs/releases.md
docs/registry.md
docs/runners.md
docs/security.md
docs/rollback.md
docs/observability.md
docs/gitops.md
docs/qa.md
```

Preservar documentos existentes.

Não duplicar informações.

A documentação deverá conter:

- Sumário navegável.
- Diagramas Mermaid.
- Arquitetura.
- Responsabilidades.
- Workflows.
- Versionamento.
- GHCR.
- Releases.
- Segurança.
- RBAC.
- Runners.
- Ambientes.
- Deploy.
- Rollback.
- Logz.io.
- QA.
- Runbooks.
- Roadmap.
- Referências oficiais.
- Decisões confirmadas.
- Propostas.
- Pendências.

## 43. Referências oficiais

GitHub Actions:

https://docs.github.com/en/actions

GitHub Packages:

https://docs.github.com/en/packages

GitHub Container Registry:

https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry

Kubernetes:

https://kubernetes.io/docs/

K3s:

https://docs.k3s.io/

Kustomize:

https://github.com/kubernetes-sigs/kustomize

OpenTelemetry:

https://opentelemetry.io/docs/

Logz.io:

https://docs.logz.io/

Semantic Versioning:

https://semver.org/

Consultar documentação atualizada antes de selecionar versões e implementar configurações.

## 44. Restrições operacionais

A primeira etapa deverá ser exclusivamente de auditoria e planejamento.

Durante essa etapa:

- Não instalar dependências.
- Não modificar o cluster.
- Não executar kubectl apply.
- Não executar kubectl delete.
- Não executar kubectl patch.
- Não executar helm install.
- Não executar helm upgrade.
- Não reiniciar serviços.
- Não acessar valores de Secrets.
- Não criar tokens.
- Não registrar runners.
- Não publicar imagens.
- Não criar releases.
- Não alterar DNS.
- Não alterar NSX-T.
- Não modificar a visibilidade de repositórios.
- Não transferir repositórios.
- Não realizar commits.
- Não realizar push.
- Não gerar custos.

Após apresentar o diagnóstico, aguardar autorização para implementar as fases aprovadas.

As alterações locais de código deverão ser realizadas em branch dedicada, após autorização.

Não habilitar deploy de produção automaticamente.

## 45. Matriz de decisões

| Componente | Definição | Status inicial |
|---|---|---|
| GitHub Actions | CI/CD | Confirmado |
| RDK-Kube | Infraestrutura e releases | Existente |
| Unifique-One/uw | Código-fonte | Existente |
| K3s | Orquestração | Confirmado |
| Kustomize | Manifests | Existente |
| GHCR | Registry pretendido | Implementação pendente |
| Logz.io | Observabilidade | Definido |
| versions.yaml | Fonte de versões | Existente |
| Runner privado | Deploy | Homologação pendente |
| Staging | Homologação | Avaliação pendente |
| GitHub App | Comunicação entre repositórios | Proposto |
| Cosign | Assinatura OCI | Proposto |
| SBOM | Inventário de componentes | Proposto |
| GitOps | Reconciliação contínua | Evolução futura |
| Repositório corporativo privado | Governança | Aprovação pendente |
| Deploy automático em produção | Continuous Delivery | Bloqueado até homologação |
| Zabbix | Observabilidade | Proibido |
| Jenkins | CI/CD | Descartado |
| Docker Swarm | Orquestração | Descartado |

Atualizar a matriz após a auditoria.

## 46. Relatório inicial obrigatório

Antes de iniciar a implementação, apresentar:

1. Estado atual do Unifique-One/uw.
2. Estado atual do RDK-Kube.
3. Estado real do cluster K3s.
4. Workflows existentes.
5. Resultado das últimas execuções disponíveis.
6. Releases existentes.
7. Packages existentes no GHCR.
8. Estado dos runners.
9. Problemas de segurança.
10. Informações corporativas expostas.
11. Problemas nos scripts.
12. Problemas de versionamento.
13. Compatibilidade Git SHA-256.
14. Arquitetura recomendada.
15. Arquivos que precisam de alterações.
16. Dependências necessárias.
17. Riscos operacionais.
18. Plano de implementação.
19. Critérios de aceitação.
20. Decisões que exigem autorização.

Diferenciar fatos observados, hipóteses, propostas e limitações.

## 47. Resultado esperado

Estabelecer um pipeline corporativo de CI/CD para o Unifique Workspace.

Cada aplicação deverá possuir um ciclo de desenvolvimento e versionamento independente.

Cada imagem deverá ser testada, analisada, versionada e publicada no GHCR.

O RDK-Kube deverá representar o estado desejado da infraestrutura e controlar as releases da plataforma.

O cluster K3s deverá receber exclusivamente versões homologadas e autorizadas.

O Logz.io deverá centralizar a observabilidade autorizada.

As implantações deverão ser rastreáveis, reproduzíveis, auditáveis e recuperáveis.

O pipeline deverá permitir a evolução independente dos aplicativos sem comprometer a disponibilidade dos demais serviços.

Iniciar pela auditoria completa.

Apresentar o diagnóstico.

Aguardar autorização antes de implementar ou implantar alterações.

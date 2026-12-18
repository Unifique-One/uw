# UNIFIQUE WORKSPACE | UW AI

## 1. Instrução principal

Criar o arquivo `docs/uwai.md` no repositório oficial do Unifique Workspace.

Esse documento deverá ser a referência técnica e arquitetural oficial do UW AI, contemplando desenvolvimento, infraestrutura, segurança, inteligência artificial, agentes autônomos, integrações, provisionamento, multi-tenancy, observabilidade e evolução comercial.

Antes de escrever o documento, analisar integralmente o repositório existente, o AGENTS.md e as demais documentações do projeto.

Caso o arquivo `docs/uwai.md` já exista, preservar as informações válidas e atualizar seu conteúdo sem remover decisões anteriores devidamente confirmadas.

## 2. Identificação do projeto

- Empresa: Unifique
- Produto: Unifique Workspace
- Aplicação: UW AI
- Nome interno: `unifique-uwai`
- Website corporativo: https://unifique.com.br
- Workspace: https://workspace.unifique.cloud
- Aplicação: https://workspace.unifique.cloud/ai
- Domínio dedicado proposto: https://ai.unifique.cloud
- Repositório: https://github.com/Unifique-One/uw
- Infraestrutura: Kubernetes K3s
- Object Storage pretendido: Dell ECS S3
- Motor de automação integrado: Activepieces

## 3. Objetivo estratégico

Construir uma plataforma corporativa de inteligência artificial integrada ao Unifique Workspace, permitindo que cada usuário e organização possua seu próprio ambiente lógico de inteligência artificial.

O UW AI deverá funcionar como uma camada centralizada de inteligência para todos os aplicativos do Unifique Workspace.

A arquitetura também deverá permitir a evolução futura para uma plataforma independente de inteligência artificial comercializada pela Unifique.

Modalidades previstas:

- AI as a Service.
- LLM as a Service.
- Agent as a Service.
- RAG as a Service.
- Private AI.
- GPU as a Service, mediante disponibilidade de infraestrutura.
- API de inteligência artificial.
- Inteligência artificial corporativa.
- Assistentes pessoais.
- Agentes autônomos.
- Automação inteligente de processos.

Não limitar o UW AI a um chatbot convencional.

## 4. Regras fundamentais

- Preservar a arquitetura existente do Unifique Workspace.
- Utilizar o cluster Kubernetes K3s existente.
- Não utilizar Docker Swarm.
- Priorizar projetos open source com licenciamento compatível com comercialização.
- Reutilizar funcionalidades existentes.
- Não desenvolver novamente componentes maduros sem justificativa técnica.
- Não criar uma instalação completa de IA para cada usuário.
- Garantir isolamento lógico entre contas e organizações.
- Não utilizar dados fictícios para simular funcionalidades operacionais.
- Não expor credenciais no frontend.
- Não utilizar travessões nos textos e documentações.
- Utilizar linguagem humana, técnica e profissional.
- Não apresentar funcionalidades como concluídas sem testes.
- Não alterar aplicativos existentes sem necessidade.
- Não remover mecanismos de licenciamento de projetos terceiros.
- Diferenciar decisões confirmadas, propostas, dependências e integrações pendentes.

## 5. Stack tecnológica proposta

Analisar os seguintes projetos oficiais.

| Componente | Tecnologia | Repositório |
|---|---|---|
| Interface de IA | LibreChat | https://github.com/danny-avila/LibreChat |
| AI Gateway | LiteLLM | https://github.com/BerriAI/litellm |
| Inferência privada | vLLM | https://github.com/vllm-project/vllm |
| Inferência local | Ollama | https://github.com/ollama/ollama |
| Banco vetorial | Qdrant | https://github.com/qdrant/qdrant |
| Processamento documental | Docling | https://github.com/docling-project/docling |
| Pesquisa web | SearXNG | https://github.com/searxng/searxng |
| Observabilidade de IA | Logz.io | https://docs.logz.io/ |
| Speech-to-Text | faster-whisper | https://github.com/SYSTRAN/faster-whisper |
| Geração de imagens | ComfyUI | https://github.com/comfyanonymous/ComfyUI |
| Automação | Activepieces | https://github.com/activepieces/activepieces |

Stack inicial prioritária:

- LibreChat.
- LiteLLM.
- MongoDB.
- PostgreSQL.
- Provedor de inferência autorizado.
- Integração com o sistema de autenticação existente.

Stack de expansão:

- vLLM.
- Qdrant.
- Docling.
- SearXNG.
- Logz.io.
- Dell ECS S3.
- Serviços de voz.
- Serviços de geração de imagens.
- Agentes autônomos.

Validar as versões, licenças, dependências e requisitos de cada componente.

Não instalar todos os componentes simultaneamente.

## 6. Arquitetura de domínios e DNS

Domínio dedicado proposto:

`ai.unifique.cloud`

Registro DNS pretendido:

```text
Zona: unifique.cloud
Tipo: A
Nome: ai
Destino: IPv4 do Load Balancer ou Ingress
TTL: 300
```

Não inventar endereços IP.

Identificar a infraestrutura de entrada existente no K3s.

Utilizar TLS válido e mecanismos de gerenciamento de certificados compatíveis com o ambiente.

Organização proposta:

```text
workspace.unifique.cloud/ai
    Interface integrada ao Workspace

ai.unifique.cloud
    Plataforma central de inteligência artificial

ai.unifique.cloud/v1
    API pública autenticada

ai.unifique.cloud/v1/models
    Catálogo de modelos autorizados

ai.unifique.cloud/v1/chat/completions
    Inferência conversacional

ai.unifique.cloud/v1/embeddings
    Geração de embeddings
```

Os endpoints deverão ser implementados conforme as capacidades efetivamente suportadas pelo AI Gateway.

Não expor diretamente os serviços internos do LiteLLM, vLLM, Ollama, MongoDB, PostgreSQL ou Qdrant.

## 7. Arquitetura lógica

```text
Unifique Workspace
    |
    +-- UW AI Frontend
    |
    +-- ai.unifique.cloud
            |
            +-- Ingress / TLS
            |
            +-- Autenticação e autorização
            |
            +-- UW AI Gateway
                    |
                    +-- LiteLLM
                    |
                    +-- Private AI
                    |   +-- vLLM
                    |   +-- Ollama
                    |   +-- GPU Workers
                    |
                    +-- External AI Providers
                    |
                    +-- RAG
                    |   +-- Docling
                    |   +-- Qdrant
                    |   +-- Dell ECS S3
                    |
                    +-- UW Tools
                    |   +-- MCP
                    |   +-- APIs
                    |
                    +-- UW Automate
                    |   +-- Activepieces
                    |
                    +-- Observabilidade
```

Centralizar o acesso aos modelos através do LiteLLM.

Evitar que cada aplicação implemente sua própria integração independente com provedores de IA.

## 8. LibreChat

Avaliar o LibreChat como base da interface conversacional do UW AI.

Aproveitar funcionalidades nativas relacionadas a:

- Conversas.
- Histórico.
- Seleção de modelos.
- Agentes.
- Ferramentas.
- MCP.
- Upload de documentos.
- Pesquisa.
- Geração de código.
- Renderização de Markdown.
- Streaming de respostas.
- Organização de conversas.
- Configurações individuais.
- Autenticação.

Analisar profundamente a arquitetura do LibreChat e sua integração com o frontend existente do Unifique Workspace.

Não substituir automaticamente o frontend atual.

Determinar se será mais adequado integrar o LibreChat, adaptar sua interface ou utilizar componentes compatíveis com a arquitetura existente.

Preservar as atribuições legais exigidas pelo projeto.

## 9. Identidade visual

Nome comercial:

**UW AI**

Nome interno:

`unifique-uwai`

Paleta oficial do Workspace:

```text
Primary Indigo: #1C1085
Cyan:           #08CFE8
Blue:           #06A9EC
Yellow:         #FFDB00
```

Preservar o Design System existente.

Contemplar:

- Logotipo UW AI.
- Favicon.
- Temas claro e escuro.
- Interface responsiva.
- Sidebar.
- Histórico de conversas.
- Seletor de modelos.
- Gerenciamento de agentes.
- Gerenciamento de documentos.
- Gerenciamento de memória.
- Gerenciamento de ferramentas.
- Gerenciamento de chaves de API.
- Indicadores de consumo.
- Configurações pessoais.
- Internacionalização pt-BR.
- Navegação integrada ao Workspace.

Não apresentar modelos indisponíveis como se estivessem operacionais.

## 10. Multi-tenancy

Cada conta criada no Unifique Workspace deverá possuir seu próprio ambiente lógico UW AI.

Cada ambiente individual deverá contemplar:

- Histórico privado de conversas.
- Memória individual.
- Agentes personalizados.
- Documentos privados.
- Base de conhecimento.
- Configurações pessoais.
- Ferramentas autorizadas.
- Modelos disponíveis.
- Cotas de utilização.
- Histórico de consumo.
- Chaves de API, quando autorizadas.
- Permissões.
- Logs e auditoria.
- Preferências de privacidade.

Modelo conceitual:

```text
unifique-uwai
    |
    +-- Organization A
    |   +-- User A1
    |   +-- User A2
    |   +-- Shared Knowledge Base
    |
    +-- Organization B
    |   +-- User B1
    |   +-- User B2
    |   +-- Shared Knowledge Base
    |
    +-- Organization C
        +-- User C1
```

Cada organização deverá possuir isolamento lógico em todas as camadas relevantes.

Validar isolamento em:

- MongoDB.
- PostgreSQL.
- Qdrant.
- Dell ECS S3.
- Cache.
- Filas.
- Logs.
- Conversas.
- Memórias.
- Embeddings.
- Agentes.
- Ferramentas.
- Credenciais.
- Consumo de modelos.

Não confiar exclusivamente em filtros aplicados pelo frontend.

Não utilizar endereços de e-mail como identificadores primários.

Utilizar identificadores internos imutáveis.

## 11. Provisionamento automático

Integrar o UW AI ao mecanismo de cadastro existente do Unifique Workspace.

Fluxo esperado:

```text
Conta criada
    |
UW Core
    |
Evento de provisionamento
    |
UW AI Provisioner
    |
Validar usuário e organização
    |
Criar ou recuperar ambiente lógico
    |
Associar plano contratado
    |
Aplicar permissões e cotas
    |
Configurar modelos disponíveis
    |
Registrar auditoria
    |
Disponibilizar UW AI
```

O provisionamento deverá ser:

- Automático.
- Assíncrono.
- Idempotente.
- Resiliente.
- Auditável.
- Orientado a eventos.
- Recuperável.

Contemplar criação, suspensão, reativação, alteração de plano, exportação e exclusão de conta.

Não criar chaves de API externas desnecessariamente.

Quando aplicável, utilizar chaves virtuais gerenciadas pelo LiteLLM.

Validar previamente a disponibilidade desses mecanismos na edição licenciada.

## 12. LiteLLM AI Gateway

Utilizar o LiteLLM como candidato principal para centralização de modelos.

Responsabilidades:

- API compatível com OpenAI.
- Roteamento de modelos.
- Autenticação.
- Autorização.
- Controle de consumo.
- Rate limiting.
- Controle de orçamento.
- Gerenciamento de chaves virtuais.
- Catálogo de modelos.
- Balanceamento.
- Fallback.
- Monitoramento.
- Auditoria.
- Controle de custos.

Avaliar os recursos disponíveis nas edições Community e Enterprise.

Não presumir que todos os controles comerciais estão disponíveis gratuitamente.

Não disponibilizar a master key do LiteLLM aos usuários.

As chaves dos provedores deverão permanecer exclusivamente no backend.

## 13. Provedores de inteligência artificial

Planejar suporte aos seguintes provedores, mediante autorização e contratação:

- OpenAI.
- Anthropic.
- Google Gemini.
- NVIDIA NIM.
- NVIDIA API.
- Microsoft Azure OpenAI.
- AWS Bedrock.
- Mistral AI.
- DeepSeek.
- Groq.
- OpenRouter.
- Provedores compatíveis com OpenAI.
- vLLM.
- Ollama.

Não contratar serviços, gerar custos ou enviar informações corporativas para provedores externos sem autorização.

Implementar políticas de roteamento que considerem:

- Sensibilidade dos dados.
- Organização.
- Plano contratado.
- Modelo autorizado.
- Custo.
- Disponibilidade.
- Latência.
- Localização do processamento.
- Capacidade computacional.
- Requisitos de privacidade.

O fallback para provedores externos não poderá ocorrer quando a política da organização exigir processamento exclusivamente privado.

## 14. Catálogo de modelos UW AI

Planejar aliases comerciais para os modelos disponibilizados.

| Alias proposto | Finalidade |
|---|---|
| uw-ai-flash | Respostas rápidas |
| uw-ai-pro | Inteligência geral |
| uw-ai-reasoning | Raciocínio avançado |
| uw-ai-code | Desenvolvimento de software |
| uw-ai-vision | Análise de imagens |
| uw-ai-voice | Processamento de voz |
| uw-ai-image | Geração de imagens |
| uw-ai-embedding | Embeddings |
| uw-ai-private | Inferência privada |

Avaliar famílias de modelos como:

- Qwen.
- Llama.
- DeepSeek.
- GPT-OSS.
- Gemma.
- Mistral.
- Qwen Coder.
- Qwen VL.
- BGE.
- Whisper.
- FLUX.
- Stable Diffusion.

Os aliases não representam modelos treinados pela Unifique.

Documentar o modelo real utilizado, sua versão, licença, capacidades e limitações.

Não disponibilizar modelos sem verificar as condições de uso comercial.

## 15. Inferência privada com vLLM

Avaliar o vLLM como motor principal de inferência privada.

Antes da implantação:

- Identificar disponibilidade de GPUs.
- Identificar fabricante e modelo.
- Identificar quantidade de VRAM.
- Identificar capacidade de CPU.
- Identificar memória RAM.
- Identificar armazenamento disponível.
- Identificar conectividade entre nodes.
- Verificar drivers.
- Verificar compatibilidade CUDA ou ROCm.
- Verificar NVIDIA Container Toolkit, quando aplicável.
- Verificar Kubernetes Device Plugins.
- Verificar capacidade de agendamento de GPUs.

Avaliar:

- Continuous batching.
- Tensor parallelism.
- Pipeline parallelism.
- Quantização.
- KV Cache.
- Context window.
- Streaming.
- Throughput.
- Tokens por segundo.
- Latência.
- Concorrência.
- Disponibilidade.
- Escalabilidade.

Utilizar nodes dedicados para inferência quando necessário.

Avaliar NodeAffinity, NodeSelector, Taints, Tolerations e limites de GPU.

Não instalar drivers ou alterar nodes existentes durante a auditoria.

## 16. Ollama

Avaliar o Ollama para:

- Desenvolvimento.
- Homologação.
- Testes locais.
- Modelos menores.
- Ambientes privados de baixa concorrência.
- Inferência em CPU, quando viável.

Não utilizar simultaneamente Ollama e vLLM sem uma necessidade operacional identificada.

Priorizar vLLM para cenários de inferência compartilhada de maior escala, quando a infraestrutura e os benchmarks justificarem.

## 17. RAG corporativo

Implementar uma arquitetura de Retrieval-Augmented Generation.

Componentes propostos:

- Docling.
- Qdrant.
- Dell ECS S3.
- Modelos de embedding.
- Reranking.
- Serviço de ingestão documental.

Fluxo esperado:

```text
Documento autorizado
    |
Extração de conteúdo
    |
Normalização
    |
Classificação
    |
Chunking
    |
Geração de embeddings
    |
Indexação vetorial
    |
Consulta autorizada
    |
Recuperação de contexto
    |
Modelo de inteligência artificial
    |
Resposta com referências
```

Contemplar formatos como:

- PDF.
- DOCX.
- XLSX.
- PPTX.
- Markdown.
- TXT.
- HTML.
- CSV.
- JSON.
- Imagens com OCR, quando necessário.

A recuperação de informações deverá respeitar as permissões do documento original.

Não permitir que um usuário consulte documentos de outro tenant.

Implementar atualização e exclusão dos índices quando as permissões ou os documentos forem modificados.

Respostas baseadas em documentos deverão apresentar referências verificáveis sempre que possível.

## 18. Memória individual e corporativa

Planejar uma camada de memória persistente.

Tipos de memória:

- Memória conversacional.
- Memória de preferências.
- Memória semântica.
- Memória episódica.
- Memória de projetos.
- Memória de agentes.
- Memória corporativa compartilhada.

Permitir que o usuário:

- Consulte suas memórias.
- Atualize informações.
- Exclua informações.
- Desative a memória.
- Exporte informações.
- Controle o compartilhamento.

A memória deverá respeitar políticas de retenção e privacidade.

Não armazenar automaticamente senhas, tokens, chaves privadas ou segredos operacionais.

Não utilizar conversas de clientes para treinamento de modelos sem autorização específica e base legal adequada.

## 19. Dell ECS S3

Utilizar o Dell ECS S3 como candidato a Object Storage do UW AI.

Buckets conceituais:

```text
uw-ai-documents
uw-ai-attachments
uw-ai-artifacts
uw-ai-audio
uw-ai-images
uw-ai-exports
```

Avaliar se buckets separados são necessários ou se uma organização por prefixos oferece melhor operação e segurança.

Validar:

- Endpoint S3.
- TLS.
- AWS Signature V4.
- Path-style addressing.
- Multipart upload.
- URLs pré-assinadas.
- Criptografia.
- Políticas de acesso.
- Retenção.
- Versionamento.
- Cotas.
- Backup.
- Restauração.
- Isolamento entre tenants.

Não presumir compatibilidade integral com AWS S3.

Não expor objetos privados publicamente.

Não armazenar credenciais no código-fonte.

## 20. Pesquisa na internet

Avaliar o SearXNG como mecanismo de metapesquisa.

Contemplar:

- Pesquisa web.
- Pesquisa de notícias.
- Pesquisa técnica.
- Pesquisa documental.
- Consulta a fontes públicas.
- Recuperação de referências.
- Controle de fontes.
- Cache.
- Rate limiting.

A pesquisa deverá respeitar as condições de uso dos mecanismos consultados.

Implementar proteção contra SSRF, redirecionamentos maliciosos, conteúdo não confiável e prompt injection.

Não enviar documentos ou informações privadas dos usuários para mecanismos públicos de pesquisa.

## 21. UW AI Tools e MCP

Planejar uma camada centralizada de ferramentas.

Nome interno proposto:

`unifique-uwai-tools`

Utilizar MCP e APIs oficiais quando tecnicamente adequado.

Contemplar:

- Registro de ferramentas.
- Descoberta de capacidades.
- Autenticação.
- Autorização.
- Controle por tenant.
- Controle por usuário.
- Controle por agente.
- Auditoria.
- Aprovação de operações sensíveis.
- Revogação de acesso.
- Validação de argumentos.
- Validação de resultados.
- Limites de execução.

O modelo de IA não deverá possuir acesso direto e irrestrito aos serviços internos.

Toda execução de ferramenta deverá passar por uma camada determinística de autorização.

## 22. Integração com aplicativos UW

Planejar integração com todos os aplicativos existentes do Unifique Workspace.

| Aplicativo | Capacidade pretendida |
|---|---|
| UW Mail | Redação, classificação e resumo de e-mails |
| UW Calendar | Organização de compromissos |
| UW Contacts | Consulta autorizada de contatos |
| UW Drive | Pesquisa e análise de arquivos |
| UW Docs | Criação e revisão de documentos |
| UW Sheets | Análise de dados e fórmulas |
| UW Slides | Geração de apresentações |
| UW Meet | Transcrição e atas de reuniões |
| UW Chat | Resumo de conversas |
| UW Tasks | Organização de tarefas |
| UW Projects | Análise de projetos |
| UW Automate | Criação e execução de workflows |
| UW Forms | Criação e análise de formulários |
| UW Sign | Análise documental |
| UW Bookings | Organização de agendamentos |
| UW Notes | Organização de conhecimento |
| UW Search | Pesquisa semântica |
| UW Vault | Uso autorizado de credenciais |
| UW Console | Assistência administrativa |
| UW Voice | Interação por voz |
| UW Whiteboard | Geração de diagramas |

Não desenvolver integrações fictícias.

Utilizar exclusivamente APIs e funcionalidades efetivamente disponíveis.

Priorizar Stalwart, Bulwark, LiveKit e Activepieces, respeitando as decisões anteriores do projeto.

## 23. Integração UW AI e UW Automate

O Activepieces é o motor confirmado do UW Automate.

Repositório:

https://github.com/activepieces/activepieces

Serviço:

`unifique-uwautomate`

Responsabilidades:

```text
UW AI
    Interpretar
    Raciocinar
    Planejar
    Gerar conteúdo
    Selecionar ferramentas

UW Automate
    Agendar
    Executar
    Orquestrar
    Monitorar
    Aplicar retries
    Registrar resultados
```

Fluxo esperado:

```text
Usuário define objetivo
    |
UW AI interpreta objetivo
    |
UW AI gera plano estruturado
    |
Camada de políticas valida plano
    |
Usuário autoriza quando necessário
    |
UW Automate executa workflow
    |
Resultado retorna ao UW AI
    |
UW AI apresenta relatório
```

Não duplicar o motor de execução de workflows do Activepieces.

Utilizar o UW Automate para atividades recorrentes e de longa duração.

O processamento deverá continuar mesmo quando o navegador estiver fechado.

## 24. Agentes autônomos

Permitir que cada usuário crie seus próprios agentes.

Cada agente poderá possuir:

- Nome.
- Identidade.
- Objetivo.
- Instruções.
- Modelo de inteligência artificial.
- Memória.
- Ferramentas.
- Base de conhecimento.
- Permissões.
- Horários.
- Gatilhos.
- Orçamento.
- Limites de execução.
- Nível de autonomia.
- Histórico.
- Auditoria.

Templates propostos:

- UW Personal Agent.
- UW Executive Agent.
- UW Infrastructure Agent.
- UW Security Agent.
- UW DevOps Agent.
- UW Support Agent.
- UW Sales Agent.
- UW Research Agent.
- UW Mail Agent.
- UW Backup Agent.
- UW Developer Agent.
- UW Data Analyst Agent.

Não ativar agentes automaticamente com permissões sensíveis.

Priorizar recursos nativos do LibreChat e Activepieces antes de desenvolver um framework adicional.

## 25. Níveis de autonomia

### Nível 0: Manual

Executa somente quando solicitado.

### Nível 1: Assistido

Analisa informações e recomenda ações.

### Nível 2: Supervisionado

Planeja atividades e solicita autorização para operações sensíveis.

### Nível 3: Autônomo controlado

Executa atividades previamente autorizadas dentro de políticas e limites.

### Nível 4: Autônomo adaptativo

Planeja, executa, verifica resultados e adapta estratégias dentro de limites estabelecidos.

Todos os níveis deverão possuir:

- Auditoria.
- Controle de permissões.
- Limites financeiros.
- Limites de execução.
- Interrupção manual.
- Revogação de acesso.
- Proteção contra loops.
- Proteção contra escalonamento de privilégios.

Nenhum agente poderá alterar suas próprias permissões ou ignorar políticas administrativas.

## 26. Voz e multimodalidade

Planejar suporte a:

- Speech-to-Text.
- Text-to-Speech neural.
- Conversação por voz.
- Análise de imagens.
- Geração de imagens.
- Processamento de documentos.
- Transcrição de reuniões.
- Tradução.
- Resumo de áudio.

Projetos candidatos:

- faster-whisper.
- Whisper.
- Piper.
- Kokoro TTS.
- LiveKit.
- ComfyUI.

Avaliar qualidade em português brasileiro, latência, consumo de recursos e licenciamento dos modelos.

Aproveitar o LiveKit, já escolhido para o UW Meet, quando adequado à comunicação de áudio em tempo real.

Não duplicar infraestrutura de comunicação sem justificativa.

## 27. Infraestrutura Kubernetes K3s

Namespace proposto:

`uw-ai`

Estrutura conceitual:

```text
uw-ai
    |
    +-- unifique-uwai
    +-- unifique-uwai-gateway
    +-- unifique-uwai-provisioner
    +-- unifique-uwai-tools
    +-- librechat
    +-- litellm
    +-- mongodb
    +-- postgresql
    +-- redis
    +-- qdrant
    +-- docling
    +-- searxng
    +-- OpenTelemetry Collector
    +-- vllm
    +-- ollama
    +-- voice-workers
    +-- image-workers
    +-- ecs-s3 externo
```

Essa estrutura representa componentes candidatos, não uma obrigação de instalar todos os serviços.

Reutilizar infraestrutura existente quando houver compatibilidade, autorização e isolamento adequado.

Contemplar:

- Deployments.
- StatefulSets.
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
- PersistentVolumeClaims.
- Probes.
- SecurityContext.
- NodeAffinity.
- Backup.
- Restauração.

Utilizar imagens OCI com versões fixadas.

Não utilizar a tag latest em produção.

## 28. Segurança e LGPD

Implementar segurança em todas as camadas.

Contemplar:

- SSO.
- OAuth2.
- OpenID Connect.
- MFA.
- RBAC.
- ABAC, quando necessário.
- TLS.
- Criptografia em repouso.
- Gerenciamento de segredos.
- Isolamento multi-tenant.
- Rate limiting.
- Auditoria.
- Retenção de dados.
- Exportação de dados.
- Exclusão de dados.
- Revogação de acesso.
- Controle de ferramentas.
- Controle de provedores externos.
- Proteção contra prompt injection.
- Proteção contra SSRF.
- Proteção contra vazamento de dados.
- Proteção contra abuso de APIs.
- Proteção contra execução arbitrária.
- Proteção contra escalonamento de privilégios.

Não disponibilizar credenciais administrativas aos modelos.

Não permitir acesso irrestrito à rede corporativa.

Não permitir que documentos, páginas web ou resultados de ferramentas alterem políticas de segurança.

Classificar dados conforme as políticas corporativas.

Avaliar contratos de tratamento de dados e transferências internacionais antes de integrar provedores externos.

## 29. Observabilidade

Integrar o UW AI ao ecossistema de monitoramento da Unifique.

Plataforma definida para observabilidade:

- Logz.io.
- OpenTelemetry para instrumentação.

Monitorar:

- Disponibilidade.
- Latência.
- Time to First Token.
- Tokens por segundo.
- Tokens de entrada.
- Tokens de saída.
- Consumo por usuário.
- Consumo por organização.
- Consumo por modelo.
- Custo por requisição.
- Custo por organização.
- Taxa de erros.
- Requisições simultâneas.
- Profundidade das filas.
- CPU.
- RAM.
- GPU.
- VRAM.
- Temperatura de GPU.
- Armazenamento.
- Disponibilidade dos provedores.
- Falhas de autenticação.
- Falhas de provisionamento.
- Violações de políticas.

Não registrar prompts, respostas ou documentos sensíveis indiscriminadamente.

Configurar mascaramento, amostragem, controle de acesso e retenção de telemetria.

## 30. Planos comerciais

Integrar o UW AI aos planos existentes do Unifique Workspace.

Permitir controle sobre:

- Modelos disponíveis.
- Tokens mensais.
- Requisições por minuto.
- Requisições simultâneas.
- Tamanho de contexto.
- Quantidade de agentes.
- Quantidade de documentos.
- Armazenamento.
- Bases de conhecimento.
- Geração de imagens.
- Transcrição de áudio.
- Pesquisa web.
- Chaves de API.
- Ferramentas.
- Memória.
- Inferência privada.
- Recursos empresariais.

Não definir preços comerciais sem autorização.

Implementar medição de consumo e aplicação de cotas no backend.

Prever mecanismos de proteção contra custos inesperados.

## 31. API comercial

Planejar uma API compatível com OpenAI.

Exemplo conceitual:

```bash
curl https://ai.unifique.cloud/v1/chat/completions \
  -H "Authorization: Bearer ${UW_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "uw-ai-pro",
    "messages": [
      {
        "role": "user",
        "content": "Explique a arquitetura do Kubernetes."
      }
    ],
    "stream": false
  }'
```

Contemplar, conforme suporte efetivo:

- Chat Completions.
- Responses API.
- Models.
- Embeddings.
- Streaming.
- Audio Transcriptions.
- Audio Speech.
- Images.
- Tool Calling.
- Structured Outputs.

Documentar as diferenças de compatibilidade entre modelos e provedores.

Não anunciar endpoints não implementados.

## 32. Estrutura do repositório

Adaptar a estrutura ao repositório existente.

Modelo conceitual:

```text
uw/
    apps/
        uw-ai/
    services/
        unifique-uwai/
        uw-ai-gateway/
        uw-ai-provisioner/
        uw-ai-tools/
        uw-ai-memory/
        uw-ai-rag/
    packages/
        uw-ai-sdk/
        uw-mcp-sdk/
        uw-agent-sdk/
    infrastructure/
        kubernetes/
            uw-ai/
    docs/
        uwai.md
```

Não criar todos esses diretórios automaticamente.

O arquivo `docs/uwai.md` deverá ser criado inicialmente como documentação central.

Dividir a documentação em arquivos adicionais somente quando necessário e de acordo com a organização existente.

Imagem OCI própria proposta, caso seja necessário construir uma distribuição personalizada:

```text
ghcr.io/unifique-one/unifique-uwai
```

## 33. Engenharia de software

Aplicar padrões adequados ao projeto:

- Programação Orientada a Objetos.
- Programação Estruturada.
- Programação Funcional.
- Programação Orientada a Eventos.
- SOLID.
- DRY.
- KISS.
- Clean Architecture.
- Domain-Driven Design.
- API-first.
- Event-driven Architecture.
- DevOps.
- GitOps.
- Infrastructure as Code.
- Test-Driven Development.
- CI/CD.

Preservar as linguagens e frameworks existentes.

Não reescrever projetos upstream em outras linguagens.

Priorizar modularidade, segurança, compatibilidade e manutenção.

## 34. CI/CD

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
- Build OCI.
- Assinatura de imagens.
- Versionamento.
- Validação Helm.
- Validação Kubernetes.
- Homologação.
- Rollback.
- Avaliação de modelos.
- Testes de qualidade de respostas.
- Testes de isolamento.
- Testes de prompt injection.
- Testes de consumo e limites.

Não realizar push, publicação ou implantação sem autorização.

## 35. Licenciamento

Analisar individualmente:

- Licença do LibreChat.
- Licença do LiteLLM.
- Licença do vLLM.
- Licença do Ollama.
- Licença do Qdrant.
- Licença do Docling.
- Licença do SearXNG.
- Contrato e retenção do Logz.io.
- Licença do Activepieces.
- Licenças dos modelos de linguagem.
- Licenças dos modelos de voz.
- Licenças dos modelos de imagem.
- Licenças das dependências.

Diferenciar:

- Open source.
- Open weights.
- Source available.
- Community Edition.
- Enterprise Edition.
- Licença comercial.
- Restrições de branding.
- Restrições de redistribuição.
- Restrições de hospedagem comercial.

Não presumir que modelos com pesos disponíveis possuem licença irrestrita para comercialização.

Documentar a versão analisada e a origem das informações.

## 36. QA e critérios de aceitação

Planejar testes que comprovem:

- Criação de duas contas independentes.
- Provisionamento automático.
- Autenticação integrada.
- Isolamento de conversas.
- Isolamento de memória.
- Isolamento de documentos.
- Isolamento de embeddings.
- Isolamento de agentes.
- Isolamento de credenciais.
- Bloqueio de acesso cruzado.
- Seleção de modelos.
- Streaming de respostas.
- Controle de cotas.
- Controle de custos.
- Revogação de chaves.
- Recuperação de falhas.
- Integração com UW Automate.
- Execução autorizada de ferramentas.
- Proteção contra prompt injection.
- Proteção contra SSRF.
- Exportação de dados.
- Exclusão de dados.
- Backup e restauração.
- Observabilidade.
- Compatibilidade com dispositivos móveis.

Para inferência privada, realizar benchmarks controlados após autorização.

Avaliar qualidade das respostas em português brasileiro.

Não considerar o UW AI pronto para produção sem comprovação de segurança multi-tenant.

## 37. Roadmap

### Fase 1: Discovery

- Auditoria do repositório.
- Auditoria do K3s.
- Análise da página `/ai`.
- Inventário de infraestrutura.
- Inventário de GPUs.
- Análise de licenciamento.
- Definição da arquitetura.

### Fase 2: AI Foundation

- LibreChat.
- LiteLLM.
- MongoDB.
- PostgreSQL.
- Provedor de inferência autorizado.
- Ingress.
- TLS.
- Integração inicial com Workspace.

### Fase 3: Multi-tenancy

- Autenticação.
- Provisionamento.
- Isolamento.
- Cotas.
- Chaves virtuais.
- Auditoria.
- Ciclo de vida das contas.

### Fase 4: Knowledge

- Dell ECS S3.
- Docling.
- Qdrant.
- RAG.
- Memória.
- Pesquisa semântica.

### Fase 5: UW Integration

- UW Mail.
- UW Calendar.
- UW Drive.
- UW Contacts.
- UW Meet.
- UW Automate.
- MCP.
- Ferramentas autorizadas.

### Fase 6: Private AI

- Nodes de inferência.
- GPUs.
- vLLM.
- Modelos privados.
- Benchmarks.
- Escalabilidade.
- Políticas de roteamento.

### Fase 7: Autonomous AI

- Agentes pessoais.
- Agentes empresariais.
- Agendamentos.
- Execuções recorrentes.
- Aprovações.
- Memória persistente.
- Integração com Activepieces.

### Fase 8: Multimodal AI

- Speech-to-Text.
- TTS neural.
- Conversação por voz.
- Análise de imagens.
- Geração de imagens.
- Transcrição de reuniões.

### Fase 9: Unifique AI Cloud

- API comercial.
- LLM as a Service.
- Private AI.
- RAG as a Service.
- Agent as a Service.
- Governança empresarial.
- Alta disponibilidade.
- SLA.
- Billing.
- Homologação comercial.

## 38. Matriz de decisões

Registrar no documento o status de cada componente.

| Componente | Definição | Status inicial |
|---|---|---|
| Produto | UW AI | Definido |
| Serviço | unifique-uwai | Proposto |
| Domínio | ai.unifique.cloud | Proposto |
| Orquestração | K3s | Confirmado |
| Interface | LibreChat | Proposto |
| AI Gateway | LiteLLM | Proposto |
| Inferência privada | vLLM | Proposto |
| Inferência local | Ollama | Proposto |
| Object Storage | Dell ECS S3 | Homologação pendente |
| Automação | Activepieces | Confirmado para UW Automate |
| Banco vetorial | Qdrant | Proposto |
| Processamento documental | Docling | Proposto |
| Pesquisa web | SearXNG | Proposto |
| Observabilidade de IA | Logz.io | Definido |
| Comunicação em tempo real | LiveKit | Confirmado para UW Meet |
| GPUs | A identificar | Pendente |
| Provedores externos | A definir | Pendente |
| Licenciamento comercial | A validar | Pendente |
| Provisionamento individual | Arquitetura multi-tenant | Requisito proposto |

Atualizar essa matriz conforme decisões efetivamente autorizadas e evidências coletadas.

## 39. Restrições operacionais

A tarefa inicial consiste exclusivamente na análise e criação ou atualização de `docs/uwai.md`.

Não realizar implantação.

Não criar apontamentos DNS.

Não instalar dependências.

Não executar kubectl apply.

Não executar kubectl delete.

Não executar kubectl patch.

Não executar helm install ou upgrade.

Não alterar bancos de dados.

Não acessar valores de Secrets.

Não instalar drivers de GPU.

Não reiniciar serviços.

Não contratar APIs externas.

Não realizar chamadas que gerem custos.

Não enviar informações corporativas para serviços externos.

Não publicar imagens OCI.

Não realizar commits ou push sem autorização.

Caso seja necessário alterar qualquer outro arquivo, apresentar previamente a justificativa.

## 40. Entrega final

Criar ou atualizar:

`docs/uwai.md`

O documento deverá conter:

- Sumário navegável.
- Objetivo estratégico.
- Arquitetura técnica.
- Diagramas Mermaid.
- Stack tecnológica.
- Repositórios oficiais.
- Estratégia multi-tenant.
- Provisionamento automático.
- Integração com UW Automate.
- Integração com aplicativos UW.
- Infraestrutura Kubernetes.
- Segurança.
- LGPD.
- Licenciamento.
- Observabilidade.
- Estratégia comercial.
- Roadmap.
- Critérios de aceitação.
- Matriz de decisões.
- Riscos.
- Dependências.
- Pendências.
- Referências oficiais.

Ao finalizar, apresentar um resumo contendo:

1. Arquivo criado ou atualizado.
2. Arquitetura identificada.
3. Tecnologias recomendadas.
4. Decisões confirmadas.
5. Propostas ainda não homologadas.
6. Riscos encontrados.
7. Dependências pendentes.
8. Próxima etapa recomendada.

O resultado esperado é estabelecer o UW AI como a camada central de inteligência artificial do Unifique Workspace e preparar sua evolução futura para uma plataforma comercial de inteligência artificial da Unifique.

Inicie pela análise do ambiente existente e pela criação da documentação oficial em `docs/uwai.md`.

Não inicie a implantação sem autorização.

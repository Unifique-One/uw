# Unifique Workspace | Observabilidade e pilotos

Logz.io é a plataforma de observabilidade do Workspace. A primeira integração cobre eventos HTTP da API Go. O código não habilita coleta geral de logs do cluster. Métricas e rastreamento distribuído ainda dependem de homologação com OpenTelemetry.

## Configuração

O Deployment unifique-backend da revisão local do rdk-kube aceita o Secret opcional `uw-integrations` no mesmo namespace. Provisionar as chaves via gestão de segredos. Não salvar valores no Git ou no frontend. Cada mudança nas variáveis exige uma nova carga do processo.

| Chave | Uso |
|---|---|
| LOGZIO_LISTENER | Host regional da conta, sem protocolo, porta ou caminho |
| LOGZIO_LOGS_TOKEN | Token de envio de logs, distinto de uma chave de administração |
| UW_PILOT_GRANTS | Objeto JSON indexado pelo sub do Keycloak, com Tenant imutável, AI e Automate booleanos por usuário. Um tenant por identidade neste piloto |
| UW_LITELLM_URL | Origem HTTPS do gateway privado com política de modelos aprovada |
| UW_AI_MODEL | Alias fixado no servidor |
| UW_AI_VIRTUAL_KEY | Chave virtual limitada ao modelo, orçamento e taxa do piloto |
| UW_AP_EMBED_LICENSED | Habilitar com true somente após validar o contrato Embed e instalar o SDK autorizado |
| UW_AP_URL | Origem HTTPS do Activepieces homologado |
| UW_AP_KEY_ID | Identificador da chave de assinatura de embedding |
| UW_AP_SIGNING_KEY | Chave RSA privada PEM de pelo menos 2048 bits, exclusiva para o Activepieces |

## Dados enviados

A API envia JSON delimitado por linhas via HTTPS na porta 8071, tipo uw-api. A lista permitida contém serviço, módulo predefinido, código HTTP, duração em milissegundos e horário UTC. Não registrar a URL do listener em proxies, pois a autenticação de ingestão usa a query string. O envio é assíncrono, com fila em memória para 1024 eventos. A fila cheia ou falha de entrega incrementa um contador de descarte registrado localmente. Eventos podem ser perdidos em uma reinicialização. Este fluxo não serve como trilha de auditoria.

Antes da ativação, validar região, retenção e permissão de saída. Em homologação, conferir um GET de saúde, uma chamada sem sessão e uma falha controlada. Verificar no Logz.io a ausência de identificadores, tokens e conteúdo. Criar visualizações de taxa de erro e latência p95 por módulo. Medir SSE separadamente, pois sua duração inclui a conexão aberta. Evitar coleta duplicada pelo agente do cluster.

## Pilotos

O login Keycloak fornece o identificador estável. Sessões anteriores e contas recém-criadas precisam entrar novamente para recebê-lo. O backend decide o acesso em cada chamada. Não derivar autorização de plano autodeclarado, e-mail ou dados do navegador.

UW AI aceita uma pergunta por chamada, sem histórico remoto. Limitar o gateway a rotas privadas aprovadas, sem fallback externo. O piloto limita quatro chamadas simultâneas por processo e 1024 tokens de saída por resposta. Não há cota individual implementada.

UW Automate usa assinatura RS256 com validade de dois minutos e separação de projetos pessoais por organização e usuário. Instalar o SDK oficial autorizado em `ui/public/vendor/activepieces/0.17.0.js` antes do build. Validar domínio, expiração, revogação, isolamento dos workers e permissões dos conectores na instância, inclusive com duas contas de organizações diferentes. Não há provisionamento em segundo plano nesta etapa.

Para desativar, revogar as credenciais correspondentes no provedor, retirar as variáveis daquele serviço e renovar os pods. Revogar também sessões do provedor durante a suspensão de uma conta.

## Referências

- [Logz.io HTTP](https://docs.logz.io/docs/shipping/code/http/)
- [Logz.io Kubernetes](https://docs.logz.io/docs/k8s-360/unified-helm-chart/)
- [Activepieces Embed](https://www.activepieces.com/docs/embedding/embed-builder)
- [Provisionamento Activepieces](https://www.activepieces.com/docs/embedding/provision-users)

# Escopo do backend do UW S3

## Endpoints e fronteiras

O endpoint de dados contratado é https://s3.unifique.cloud. O console de gerenciamento https://ecs-mgm.redeunifique.com.br:8443 está atrás da VPN e não faz parte do fluxo do cliente. O Workspace usa apenas as Access Keys e Secret Keys fornecidas pelo cliente. Não pedir região, namespace, URL ou credencial administrativa.

A API deve manter o endpoint fixo no servidor, falar com o S3 por TLS validado e usar o SDK Go compatível já adotado no repositório (minio-go). Não implementar assinatura SigV4 manual. Confirmar a compatibilidade com Dell ECS e assinatura, região e endereçamento com a equipe que tem acesso à VPN antes de produção.

## Estado do protótipo atual

apps/s3/handler.go implementa POST/GET/DELETE de sessão, listagem de buckets, listagem paginada de objetos, upload e download. A sessão reside em memória por 30 minutos e é associada ao subject da sessão Workspace. O frontend nunca recebe a Secret Key. A implementação não tem testes de integração com ECS.

A conexão tenta ListBuckets. Chaves válidas com permissão apenas em buckets específicos podem falhar nessa validação. O backend precisa oferecer uma forma de validar a chave sem presumir permissão global. Após uma negação na listagem, a UI poderá solicitar o nome de um bucket que o cliente já conhece e testar ListObjects nesse escopo. Isso não altera o fluxo de credenciais, que continua sendo Access Key e Secret Key.

## Escopo de implementação

### 1. Sessão e autenticação

- Validar a sessão do Workspace e exigir subject imutável. Rejeitar sessões legadas sem subject com mensagem para novo login.
- Receber credenciais apenas no corpo TLS da requisição de conexão. Rejeitar campos extras. Nunca registrá-las em logs, erros, traces, métricas, cookies ou telemetria.
- Fixar https://s3.unifique.cloud no servidor. Desabilitar redirect HTTP e verificar certificado TLS.
- Configurar timeout por operação e uma política de timeout de sessão claramente comunicada. Revogar no logout, na desconexão e após expiração.
- Documentar que sessões em memória se perdem no reinício e não compartilham estado entre réplicas. Antes de escalar, escolher armazenamento efêmero cifrado e TTL ou manter afinidade e uma réplica. Não persistir chaves em texto claro.
- Limitar tentativas e conexões por usuário, proteger contra CSRF e impedir que identificadores recebidos no corpo definam outro usuário ou tenant.

### 2. Buckets e paginação

- Classificar respostas S3 em credencial inválida, acesso negado, bucket desconhecido, endpoint inacessível, timeout e erro de protocolo sem incluir segredos ou respostas brutas.
- Listar buckets apenas se a chave tiver ListAllMyBuckets. Em caso contrário, oferecer validação restrita a um bucket nomeado pelo cliente e limitar toda chamada subsequente a esse escopo.
- Usar tokens de continuação nativos do ECS em vez de cursor por nome. Validar bucket, prefixo e cursor no servidor. Não inferir autorização a partir do nome do bucket.
- Não percorrer buckets inteiros nem acumular listagens sem limite. Retornar metadados reais, preservar Unicode e CommonPrefixes.

### 3. Transferência de objetos

- Fazer upload e download em streaming, com tamanho máximo configurável pelo servidor, limite de concorrência, rate limit, cancelamento e backpressure.
- Capturar Content-Type de forma segura. Downloads devem usar Content-Disposition com nome sanitizado, X-Content-Type-Options nosniff e suporte a Range se validado.
- Homologar multipart no ECS antes de habilitar. Abortar uploads incompletos ao cancelar ou expirar, sem retry destrutivo automático.
- Implementar metadados com HEAD Object, prévia segura por tipo permitido e auditoria com dados mínimos.

### 4. Operações adicionais

- DELETE de objetos deve exigir confirmação no frontend e suportar resultado por item em seleção múltipla.
- Criação/exclusão de buckets, cópia, movimentação e renomeação ficam desabilitadas até validação da matriz real do ECS e da política comercial.
- Links assinados, se necessários, precisam de expiração curta, escopo de bucket e chave, resposta sem cache e teste de revogação. Não emitir URLs públicas por padrão.

### 5. Operação e testes

- Adicionar interface testável para o adaptador S3 e testes unitários com HTTP fake. Não afirmar que MinIO valida as diferenças do ECS.
- Com acesso à VPN, validar em tenant e buckets de laboratório a versão do ECS, assinatura, região, path/virtual-host addressing, namespace, IAM ACLs, ListBuckets, ListObjectsV2, HEAD, GET Range, PUT, Unicode, multipart, cancelamento e erros.
- Testar duas contas Workspace e duas chaves com permissões diferentes. Comprovar que sessão, bucket e objeto de uma conta não são reutilizáveis pela outra.
- Publicar apenas métricas agregadas e logs sem chaves, conteúdo ou URLs assinadas. Enviar observabilidade ao Logz.io conforme padrão existente.
- Manter rotas frontend/backend na mesma origem. Testar TLS externo para s3.unifique.cloud e comportamento da API quando o endpoint está inacessível.

## Critério de produção

Não liberar o backend para clientes até a validação real do Dell ECS através da VPN, a resolução da autenticação de chaves com permissões restritas, o teste de isolamento entre duas contas e a revisão de transferências, limites e recuperação. O endpoint de gerenciamento na porta 8443 não será acessado pelo Workspace.

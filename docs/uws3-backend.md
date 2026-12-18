# Escopo do backend do UW S3

## Endpoints e fronteiras

O endpoint S3 nativo de produção é https://s3.unifique.cloud. O API Gateway/load balancer direciona as chamadas HTTPS para o Dell ECS. O console de gerenciamento https://ecs-mgm.redeunifique.com.br:8443 está atrás da VPN e não faz parte do fluxo do cliente. O Workspace usa apenas as Access Keys e Secret Keys fornecidas pelo cliente.

A API deve manter o endpoint fixo no servidor, falar com o S3 por TLS validado e usar o SDK Go compatível já adotado no repositório (minio-go). Não implementar assinatura SigV4 manual. Confirmar a compatibilidade com Dell ECS e assinatura, região e endereçamento com a equipe que tem acesso à VPN antes de produção.

## Estado do protótipo atual

apps/s3/handler.go implementa POST/GET/DELETE de sessão, listagem de buckets, listagem paginada de objetos, upload e download. A sessão reside em memória por 30 minutos e é associada ao subject da sessão Workspace. O frontend nunca recebe a Secret Key. A implementação não tem testes de integração com ECS.

A conexão tenta ListBuckets. Chaves válidas com permissão apenas em buckets específicos podem falhar nessa validação. O backend precisa oferecer uma forma de validar a chave sem presumir permissão global. Após uma negação na listagem, a UI poderá solicitar o nome de um bucket que o cliente já conhece e testar ListObjects nesse escopo. Isso não altera o fluxo de credenciais, que continua sendo Access Key e Secret Key.

## Escopo de implementação

### 1. Sessão e autenticação

- Validar a sessão do Workspace e exigir subject imutável. Rejeitar sessões legadas sem subject com mensagem para novo login.
- Receber credenciais apenas no corpo TLS da requisição de conexão. Rejeitar campos extras. Nunca registrá-las em logs, erros, traces, métricas, cookies ou telemetria.
- Fixar https://s3.unifique.cloud no servidor. Usar a região de assinatura validada pelo S3 Browser (`us-east-1`), desabilitar redirect HTTP e verificar certificado TLS.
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

## Endpoint do gateway e capacidades S3

O endpoint informado pela equipe é exclusivamente HTTPS em https://s3.unifique.cloud. O host é o endpoint S3 nativo exposto pelo API Gateway/load balancer que direciona chamadas ao Dell ECS. O console administrativo https://ecs-mgm.redeunifique.com.br:8443 permanece fora do fluxo de cliente e inacessível sem VPN. As credenciais recebidas são Access Key e Secret Key do usuário S3. O SDK assina as chamadas contra o endpoint de dados usando `us-east-1`, a região configurada no S3 Browser de produção.

A interface obtém GET /api/s3/capabilities após conectar. A resposta enumera operações confirmadas pelo operador para este gateway, por exemplo createBucket, deleteBucket, versioning, objectVersions, lifecycle, cors, policy, objectLock, objectTags, deleteObjects, metadata e preview. Ausência de uma operação significa desativada. Não deduzir capacidades somente pela versão do SDK.

### Bucket e versões

- Criar bucket com região/namespace definidos no backend, caso o produto exija. A interface não pergunta esses dados ao cliente até que a equipe confirme esse requisito.
- Excluir bucket com confirmação do nome e aviso destrutivo. Retornar erro específico quando houver objetos, versões ou marcadores que impeçam a exclusão. A API nunca esvazia o bucket implicitamente.
- Consultar e alterar estado de versionamento por bucket. Mostrar Enabled, Suspended ou não configurado, advertir que suspender não remove versões anteriores e confirmar qualquer alteração.
- Listar versões com paginação nativa, data, tamanho, ID, versão atual e marcador de exclusão. Baixar versão específica, restaurar criando uma nova versão e excluir uma versão apenas com confirmação e permissão.
- Listagem normal de objetos deve identificar marcadores de exclusão e versões sem misturar duplicatas na lista padrão.

Contrato sugerido com checagem de capability:

| Método | Rota | Finalidade |
|---|---|---|
| GET | /api/s3/capabilities | Capacidades autorizadas e homologadas do gateway |
| POST | /api/s3/buckets | Criar bucket permitido |
| DELETE | /api/s3/bucket?bucket=... | Excluir bucket vazio, sem limpeza recursiva implícita |
| GET/PUT | /api/s3/bucket-settings?bucket=...&section=versioning | Ler ou alterar versionamento |
| GET | /api/s3/object-versions?bucket=...&key=... | Listagem paginada das versões |
| GET | /api/s3/objects/download?bucket=...&key=...&versionId=... | Baixar versão específica |
| POST | /api/s3/objects/restore-version | Restaurar por cópia para uma nova versão |
| DELETE | /api/s3/object-version?bucket=...&key=...&versionId=... | Excluir versão autorizada |

A documentação Dell ECS 3.6.2 lista endpoints S3 para versionamento de bucket, listagem de versões e políticas CORS e bucket, além de DELETE Bucket. Lifecycle tem suporte limitado às regras de expiração e não se aplica a buckets habilitados para filesystem. Object Lock também aparece na matriz documentada. Isso não confirma a versão ECS instalada nem as regras do gateway da Unifique. Validar cada operação e permissão com o time ECS, usando bucket de laboratório, antes de liberar a capability no backend. Consulte a [matriz de compatibilidade S3 do Dell ECS](https://www.dell.com/support/manuals/en-us/ecs-appliance-software-with-encryption/ecs_pub_data_access_guide_3_3_to_3_6/s3-api-supported-and-unsupported-features?guid=guid-e21545d1-8529-4e72-a49a-ee0834a201a9) e o [guia de acesso a dados S3 do Dell ECS](https://www.dell.com/support/manuals/en-us/ecs-appliance-/ecs_pub_data_access_guide_3_3_to_3_6/s3).

### Operações de gestão inspiradas em um S3 Manager

A interface do UW S3 cobre os fluxos de navegação e gestão comuns em um console S3: alternar credenciais temporárias do próprio usuário, listar/criar/excluir buckets, editar política do bucket, pesquisar/ordenar/paginar objetos, enviar arquivos e pastas, baixar itens selecionados como ZIP, pré-visualizar formatos seguros, excluir itens em lote, gerar links temporários, verificar acesso público, exibir metadados e navegar por versões. Cada ação mutável ou que gera URL fica atrás de uma capability individual.

O backend deverá fornecer contrato para essas operações, além das configurações de bucket já listadas:

| Capability | API necessária | Observação de segurança |
|---|---|---|
| objectMetadata | HEAD Object | Não retornar credenciais ou metadados internos do sistema fora do escopo autorizado |
| objectPreview | GET em streaming | Allowlist de MIME, disposition inline segura, CSP/nosniff e limite de tamanho |
| downloadZip | POST de chaves autorizadas | Streaming ZIP, limite de objetos e bytes, validação item a item |
| deleteObjects | POST/DELETE em lote | Confirmação na UI, resultado por chave e nunca excluir versões sem escolha explícita |
| presignedDownload | POST com validade curta | Host público assinado deve ser exatamente o gateway HTTPS aprovado. Não registrar URL completa |
| publicAccessCheck | GET policy/ACL e teste seguro | Distinguir ACL, política e acesso anônimo. Não testar acesso destrutivo nem inferir publicidade apenas por HEAD autenticado |
| folderUpload | PUT para cada chave relativa | Preservar caminho relativo e Unicode, evitar sobrescrita sem confirmação clara |
| objectTags | GET/PUT/DELETE tagging | Permissões por objeto e limites do ECS |
| bucketTags | GET/PUT tagging | Exibir apenas após validação do gateway |
| lifecycle | GET/PUT lifecycle | O guia ECS 3.6.2 documenta expiração, sem ações de arquivamento, e exclui buckets filesystem-enabled |
| cors | GET/PUT/DELETE CORS | Validar origens, métodos e headers com a equipe de segurança |
| objectLock | GET/PUT bucket/object lock | Mudanças de retenção podem ser irreversíveis. Requer autorização, confirmação reforçada e validação do tipo de bucket |
| encryption | GET/PUT encryption | Refletir a política efetiva do ECS, não sugerir que a UI controla as chaves corporativas |

Usar a feature discovery para responder apenas capabilities realmente implementadas, permitidas para a credencial ativa e liberadas no gateway. A ausência da capability mantém o controle desabilitado e indica que ela ainda não está disponível. O backend deverá rejeitar chamadas mesmo que alguém fabrique uma requisição da interface.

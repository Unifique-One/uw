# UW Drive: uploads de arquivos grandes

## Causa

O navegador enviava o arquivo inteiro em uma requisição `multipart/form-data` para `/api/drive/upload`. O backend só respondia depois de receber o corpo completo, gravar temporariamente o multipart e concluir o `PutObject` no armazenamento S3. Em arquivos de vários GB, a duração dessa única requisição podia exceder o limite de tempo de um proxy ou gateway no caminho.

## Implementação

Arquivos com conteúdo agora usam uma sessão de upload e blocos S3 multipart de 32 MiB. O navegador envia um bloco por requisição `PUT`; cada bloco tem limite de 15 minutos e até três tentativas para falhas de rede e respostas temporárias. O backend verifica a sessão pelo usuário autenticado, valida o número e o tamanho esperado de cada bloco, confere todos os blocos no S3 antes de finalizar e só então registra o arquivo no catálogo. As sessões e reservas de cota ficam na tabela `drive_uploads` do appstore. A identidade do tenant continua sendo derivada da sessão autenticada.

O progresso continua sendo exibido como percentual do arquivo todo. Cancelar o envio aborta a sessão S3 e remove a reserva. A rota antiga permanece disponível para compatibilidade e para arquivos vazios. A cota total do Drive continua sendo aplicada antes da sessão e revalidada na conclusão.

## Operação e limites

O tamanho de bloco é fixo em 32 MiB, abaixo do limite de 10.000 partes para os tamanhos de arquivo admitidos pela cota atual. Uma falha num bloco pode ser repetida sem retransmitir os blocos já aceitos pelo armazenamento durante a mesma sessão do navegador. Fechar ou recarregar a página não oferece retomada automática da sessão; o usuário deve iniciar o envio novamente. Sessões expiram em 24 horas para acesso pela API.

## Validação

Validar o build do backend e do frontend no CI/CD antes da publicação. Em produção, verificar envio de arquivo acima de 1 GiB, progresso, cancelamento, repetição de bloco após falha temporária, arquivo visível após conclusão e preservação da cota.

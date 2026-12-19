# UW Notes

## Estado e causa raiz

O UW Notes usa Tiptap e persiste o campo `notes.content` como texto no PostgreSQL. O editor enviava HTML, mas a lista lateral removia somente quebras de linha, exibindo o restante como texto literal (`<h1>`, `<p>`, entre outras tags). A API tratava o corpo como texto opaco e não identificava o formato persistido. O editor também não tinha visualização sanitizada nem histórico de versões.

## Formato e compatibilidade

- Novas notas e edições feitas no editor UW Notes são serializadas como JSON estruturado ProseMirror do Tiptap.
- A coluna aditiva `notes.content_format` identifica `prosemirror-json` ou `legacy`. Registros existentes recebem o padrão `legacy`; nenhum conteúdo é reescrito para adicionar essa coluna.
- Conteúdo antigo não é migrado em lote nem alterado na leitura. O cliente reconhece JSON ProseMirror, HTML, HTML escapado, Markdown e texto puro e converte cada formato para a estrutura do editor em memória.
- Ao salvar uma nota legada editada, seu conteúdo é gravado no formato canônico JSON. O histórico preserva o conteúdo anterior antes de cada alteração.
- Tags HTML em exemplos de código são mantidas como texto quando armazenadas em nós de código. A visualização sanitiza o HTML produzido pelo Tiptap e não executa marcação ou atributos ativos.
- A tabela `notes_versions` armazena snapshots e seu formato. A aplicação não reescreve ou exclui notas existentes para habilitar esse recurso.

## Editor e operações

O editor compartilhado mantém o comportamento legado do UW Docs. No UW Notes, ele oferece edição WYSIWYG; headings H1 a H6; Markdown; negrito, itálico, sublinhado e tachado; listas numeradas, marcadores e tarefas; tabelas; links; imagens; citações; código com realce de sintaxe; separadores; desfazer/refazer; importação de HTML, Markdown e texto; exportação para HTML, Markdown e impressão para PDF; contagem de palavras; salvamento automático; e histórico restaurável.

O botão “Salvar e criar próxima” salva ou atualiza a nota, confirma sua presença na lista lateral e limpa o editor. O salvamento automático preserva a nota atual no editor. O histórico mantém até 50 versões visíveis por nota; a política de retenção do armazenamento histórico precisa ser definida antes de aumentar o volume de uso.

## API e isolamento

As rotas CRUD existentes continuam escopadas pelo e-mail da sessão autenticada. `GET /api/notes/{id}/versions` lista snapshots e `POST /api/notes/{id}/versions/{versionId}/restore` restaura uma versão do mesmo proprietário, preservando o conteúdo atual como snapshot. A associação do proprietário é verificada em todas as consultas de histórico e restauração. O backend armazena o conteúdo como string opaca; a conversão do formato acontece no cliente.

## Segurança

`DOMPurify` sanitiza HTML legado antes de abrir no editor e sanitiza a saída do ProseMirror antes da visualização e exportação HTML/PDF. A sanitização acontece no navegador: durante o prerender do Next.js, o editor e o visualizador retornam somente um placeholder, sem inserir o HTML legado na saída do servidor. O conteúdo JSON é tratado como dado, não como HTML confiável. A visualização aceita somente os elementos e atributos necessários a documentos ricos; scripts, iframes, eventos inline e objetos ativos são removidos. O acesso às notas e versões depende da sessão e do proprietário da conta.

Imagens inseridas no editor usam URL; não há upload de arquivos embutidos em base64. Antes de habilitar upload de mídia, definir armazenamento privado, validação de tipo/tamanho, antivírus e autorização por tenant.

## Backup, implantação e validação

O histórico e o formato canônico usam alterações aditivas no schema de inicialização do appstore (`content_format` e `notes_versions`). Antes de qualquer implantação que aplique essas alterações em produção, criar e validar backup do PostgreSQL e confirmar o procedimento de restauração. Nenhuma migração de dados de notas foi incluída.

Verificações de regressão: lint e build do frontend, `go test ./...` na API e verificação de fluxo para HTML, HTML escapado, Markdown, texto puro e JSON; salvar, recarregar, reabrir, restaurar e inspecionar conteúdo com tags dentro de blocos de código. Homologar isolamento com duas contas antes da produção.

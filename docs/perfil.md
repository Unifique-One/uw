# Perfil e configurações pessoais

O perfil é isolado pelo e-mail obtido da sessão autenticada. O usuário pode salvar nome de exibição, status curto, cor das iniciais e avatar próprio. O endereço de e-mail continua vindo do provedor de identidade e é somente leitura.

## Avatar

- Formatos aceitos: PNG, JPEG e GIF, incluindo GIF animado.
- Limite de 2 MiB por arquivo e 4096 x 4096 pixels, com limite de 16 milhões de pixels.
- Seleção de arquivo ou arrastar e soltar, prévia antes de salvar, indicação de tipo/tamanho e cancelamento da troca.
- A API verifica assinatura e tipo real do arquivo; não confia no nome nem no MIME informado pelo navegador.
- O avatar fica em `uw_profiles` no PostgreSQL e é entregue por rota autenticada com `nosniff` e cache privado.
- A remoção volta a exibir as iniciais com uma cor da paleta Unifique.

## API e privacidade

- `GET` e `PUT /api/profile` leem e atualizam somente o perfil associado à sessão atual.
- `GET` e `DELETE /api/profile/avatar` entregam ou removem o avatar do próprio usuário.
- O frontend atualiza o avatar do cabeçalho após salvar, sem exigir novo login.
- A tabela `uw_profiles` é criada de forma aditiva. Fazer e validar backup do PostgreSQL antes da implantação de produção que aplique a alteração de schema.

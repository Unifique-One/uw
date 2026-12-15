# REGRAS DO PROJETO — UNIFIQUE CLOUD

## Tela de Login
- **A TELA DE LOGIN NUNCA DEVE MUDAR.**
- Deve permanecer com o padrão atual (layout, posição, cores, logo, animação, menu, LDAP, textos).
- Alterações permitidas apenas quando explicitamente solicitadas, e nunca mudar estrutura/padrão visual sem pedido.

## Domínio / Proxy
- Não pode ocorrer redirect de `https://cloud.unifique.cloud/login` para `https://cloud.unifique.cloud:8080/login`.
- O frontend deve ser servido atrás do Nginx no host (porta 443), com upstream nos containers Podman (porta 8080 interna).

## Infra / Deploy
- Frontend em HA com 3 containers Podman: `unifique-cloud-01`, `unifique-cloud-02`, `unifique-cloud-03`.
- Rede Podman: `10.10.90.0/24` (gateway `10.10.90.1`).
- IDP Unifique: Authentik em 3 containers (`unifique-auth-01/02/03`), integrado ao frontend.

## LOGO DA MARCA (obrigatório — vale para qualquer LLM/contribuidor)
- **Nunca usar a logo como URL de arquivo** (ex.: `src="/img/cloud_s-fundo.webp"`) em páginas/componentes do frontend.
- **Sempre usar a logo como base64 inline** no atributo `src` (`src="data:image/webp;base64,..."`). Isso impede o download direto da imagem.
- **Sempre sem fundo/caixa/card atrás da logo** (sem background, sem border, sem `shape`/`pill`/`rounded` container). A logo aparece "limpa" diretamente sobre o fundo.
- **Sidebar (projeto)**: logo sobre fundo navy `#0a2540`, sem container branco; alinhada ao topo; aparência idêntica ao `/projects`.
- **Header de `/projects`**: logo sobre fundo claro, sem caixa.
- **Nunca adicionar fundo branco, sombra, borda ou box atrás da logo** em nenhum contexto.
- **O usuário pode substituir a imagem da logo**, mas deve manter o padrão (base64 inline, sem container).
- Referência atual: `components/console/Sidebar.vue`, `pages/projects.vue`, `pages/login.vue`.

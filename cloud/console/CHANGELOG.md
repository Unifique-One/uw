# Changelog - Console Unifique Cloud

## v2.5.1 - Melhorias de UX e Tema (05/03/2026)

### ✨ Novas Funcionalidades

#### 1. Logo Oficial na Tela de Login
- ✅ Logo Unifique adicionada na tela de login
- ✅ Logo posicionada centralmente acima do formulário
- ✅ Imagem otimizada e responsiva

#### 2. Sistema de Temas (Claro/Escuro)
- ✅ Tema Claro (padrão)
- ✅ Tema Escuro com cores oficiais Unifique
- ✅ Botão de alternância de tema no sidebar
- ✅ Modal de configuração de tema com preview
- ✅ Persistência da preferência do usuário
- ✅ Cores adaptadas para ambos os temas:
  - Tema Claro: Azul #004b93 (principal)
  - Tema Escuro: Verde #a6ce39 (principal)

#### 3. Sidebar Recolhível
- ✅ Menu lateral completamente recolhível
- ✅ Botão de expandir/recolher
- ✅ Botão de fixar/desafixar menu
- ✅ Ícones visíveis quando recolhido
- ✅ Animações suaves de transição
- ✅ Auto-recolhe em dispositivos móveis
- ✅ Estado persistente (fixado/não fixado)

#### 4. Fluxo de Projetos
- ✅ Nova página de Projetos (`/projects`)
- ✅ Após login, redireciona para página de projetos
- ✅ Listagem de projetos existentes
- ✅ Criação de novos projetos via modal
- ✅ Estatísticas de projetos (total, ativos, recursos, custo)
- ✅ Acesso à console apenas após selecionar/criar projeto
- ✅ Projeto atual exibido no header da console
- ✅ Cards de projeto com hover effects

### 🎨 Melhorias Visuais

#### Dark Mode
- Todos os componentes adaptados para tema escuro
- Cards, modais e formulários com cores apropriadas
- Contraste otimizado para leitura
- Bordas e sombras ajustadas

#### Sidebar
- Logo Unifique no topo
- Ícones alinhados quando recolhido
- Indicador visual de menu ativo
- Botões de controle (recolher, fixar)
- Seção de configurações adicionada

#### Página de Projetos
- Layout em grid responsivo
- Cards interativos com hover
- Modal de criação de projeto
- Estatísticas em destaque
- Botão de logout e alternância de tema no header

### 🔧 Melhorias Técnicas

#### Composables
- `useTheme()`: Gerenciamento de tema
  - `isDark`: Estado do tema
  - `toggleTheme()`: Alternar tema
  - `setTheme(theme)`: Definir tema específico

#### Middleware
- Atualizado para suportar fluxo de projetos
- Redirecionamento inteligente baseado em autenticação e projeto selecionado
- Proteção de rotas da console

#### Stores
- `projectStore` atualizado com suporte a descrição e contagem de recursos
- Método para adicionar novos projetos dinamicamente

### 📁 Novos Arquivos

```
composables/
  └── useTheme.ts              # Gerenciamento de tema

pages/
  └── projects.vue             # Página de seleção/criação de projetos

public/
  └── img/
      └── logo_unifique.png    # Logo oficial
```

### 🔄 Arquivos Modificados

```
pages/
  ├── login.vue                # Logo adicionada
  └── index.vue                # Redirecionamento para projetos

components/console/
  ├── Sidebar.vue              # Recolhível + tema + fixar
  └── Header.vue               # Dark mode support

layouts/
  ├── console.vue              # Dark mode support
  └── auth.vue                 # Dark mode support

middleware/
  └── auth.ts                  # Fluxo de projetos

stores/
  └── project.ts               # Campos adicionais

assets/css/
  └── main.css                 # Estilos dark mode

nuxt.config.ts                 # ColorMode configurado
```

### 🎯 Fluxo de Navegação Atualizado

```
1. Login (/login)
   ↓
2. Projetos (/projects)
   ↓ (selecionar ou criar projeto)
3. Console (/dashboard, /compute/*, /storage/*, etc.)
```

### 🎨 Cores Oficiais Unifique

#### Tema Claro
- Principal: Azul #004b93
- Destaque: Verde #a6ce39
- Escuro: #003262

#### Tema Escuro
- Principal: Verde #a6ce39
- Secundário: Azul adaptado
- Background: Slate 900/800

### 📱 Responsividade

- Sidebar auto-recolhe em telas < 1024px
- Grid de projetos adaptativo (1-3 colunas)
- Modal responsivo
- Cards otimizados para mobile

### ⚡ Performance

- Transições CSS otimizadas
- Lazy loading de componentes
- Estado persistente do tema
- Animações suaves (300ms)

### 🐛 Correções

- Redirecionamento após login corrigido
- Proteção de rotas da console
- Validação de projeto selecionado
- Dark mode em todos os componentes

### 📝 Notas de Uso

#### Alternar Tema
1. Clique no ícone de paleta no sidebar
2. Selecione "Tema Claro" ou "Tema Escuro"
3. A preferência é salva automaticamente

#### Criar Projeto
1. Após login, você verá a página de projetos
2. Clique em "Novo Projeto" ou no card "+"
3. Preencha nome, descrição e domínio
4. Clique em "Criar Projeto"
5. Você será redirecionado automaticamente para a console

#### Recolher Sidebar
1. Clique no ícone de painel no topo do sidebar
2. O menu será recolhido mostrando apenas ícones
3. Clique novamente para expandir

#### Fixar/Desafixar Sidebar
1. Clique no ícone de alfinete
2. Verde = fixado (sempre visível)
3. Cinza = não fixado (pode auto-recolher)

### 🚀 Próximas Versões

- [ ] Edição de projetos existentes
- [ ] Exclusão de projetos
- [ ] Filtros e busca de projetos
- [ ] Temas personalizados
- [ ] Preferências de usuário
- [ ] Notificações em tempo real
- [ ] Multi-idioma (PT/EN)

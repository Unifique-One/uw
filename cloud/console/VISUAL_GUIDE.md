# Guia Visual - Console Unifique Cloud v2.5.2

## 🎨 Layout Atualizado

### Sidebar - Estrutura Completa

```
┌─────────────────────────────────┐
│                                 │
│      [Logo Unifique]            │ ← Centralizada
│                                 │
├─────────────────────────────────┤
│                                 │
│  📊 Dashboard                   │
│    └─ Visão Geral              │
│                                 │
│  🔐 IAM & Acesso                │
│    ├─ Usuários & API Keys       │
│    ├─ Contas & Domínios         │
│    └─ RBAC & Roles              │
│                                 │
│  🖥 Compute                     │
│    ├─ Instâncias VM             │
│    └─ Templates & ISOs          │
│                                 │
│  💾 Storage & Ceph              │
│    ├─ Unifique S3 (Ceph)        │
│    └─ Volumes & Snapshots       │
│                                 │
│  🌐 Networking & DNS            │
│    ├─ VPC & Subnets             │
│    ├─ Firewall Rules            │
│    ├─ Load Balancers            │
│    └─ DNS (PowerDNS)            │
│                                 │
│  🏗 Infraestrutura              │
│    ├─ Zones & Pods              │
│    └─ Hosts & Pools             │
│                                 │
│  ⚙️ Configurações               │
│    └─ Tema                      │
│                                 │
├─────────────────────────────────┤
│  Async Jobs Ativos: 2           │
│                                 │
│  [A] admin_unifique             │
│      ROOT / Enterprise     [⎋]  │
│                                 │
├─────────────────────────────────┤
│  [📌 Fixado] [⬅️ Recolher]      │ ← Controles no Rodapé
└─────────────────────────────────┘
```

### Sidebar Recolhido

```
┌─────┐
│     │
│ [🏢] │ ← Logo
│     │
├─────┤
│ 📊  │
│ 👥  │
│ 🏢  │
│ 🛡️  │
│ 🖥  │
│ 💿  │
│ 💾  │
│ 📦  │
│ 🌐  │
│ 🔒  │
│ 🌍  │
│ 🔗  │
│ 🗺️  │
│ 🖥️  │
│ ⚙️  │
│ 🎨  │
├─────┤
│  2  │
│ [A] │
├─────┤
│📌 ⬅️│ ← Controles
└─────┘
```

## 📱 Página de Projetos

```
┌─────────────────────────────────────────────────────────────┐
│  [🏢 Logo]  PROJETOS & SERVIÇOS              [☀️] [A] [⎋]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ Total: 4 │ │ Ativos:4 │ │ Rec: 142 │ │ R$ 4.8k  │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│                                                             │
│  Meus Projetos              [🟢 NOVO PROJETO]  ← Destaque  │
│                                                             │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────┐  │
│  │ 📁              │ │ 📁              │ │ 📁          │  │
│  │ Produção SC     │ │ Desenvolvimento │ │ Homologação │  │
│  │ ID: prj-001     │ │ ID: prj-002     │ │ ID: prj-003 │  │
│  │ ROOT            │ │ ROOT            │ │ ROOT        │  │
│  │ 42 recursos     │ │ 28 recursos     │ │ 15 recursos │  │
│  │                 │ │                 │ │             │  │
│  │ ACESSAR → [✓]  │ │ ACESSAR → [✓]  │ │ ACESSAR →  │  │
│  └─────────────────┘ └─────────────────┘ └─────────────┘  │
│                                                             │
│  ┌─────────────────┐ ┌─────────────────┐                  │
│  │ 📁              │ │     ┌───┐       │                  │
│  │ PROJETO A       │ │     │ + │       │ ← Criar Novo     │
│  │ ID: prj-004     │ │     └───┘       │                  │
│  │ ROOT            │ │  Criar Novo     │                  │
│  │ 0 recursos      │ │    Projeto      │                  │
│  │                 │ │                 │                  │
│  │ ACESSAR → [✓]  │ │                 │                  │
│  └─────────────────┘ └─────────────────┘                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Botão "Novo Projeto" - Destaque

### Visual
```
┌────────────────────────────┐
│  🟢 VERDE UNIFIQUE         │
│  ┌────────────────────┐    │
│  │  ➕ NOVO PROJETO   │    │ ← Texto Azul Unifique
│  └────────────────────┘    │    Bold, Uppercase
│       ↑                    │    Shadow Grande
│    Hover: Eleva           │
│    Shadow: Aumenta        │
└────────────────────────────┘
```

### Estados

#### Normal
```css
background: #a6ce39 (Verde Unifique)
color: #004b93 (Azul Unifique)
shadow: 0 10px 15px rgba(0,0,0,0.1)
```

#### Hover
```css
background: #95ba33 (Verde Escuro)
color: #004b93 (Azul Unifique)
shadow: 0 20px 25px rgba(0,0,0,0.15)
transform: translateY(-1px)
```

#### Active
```css
background: #8ab02d (Verde Mais Escuro)
transform: translateY(0)
```

## 🔘 Botões do Rodapé

### Layout
```
┌─────────────────────────────────┐
│  [A] admin_unifique             │
│      ROOT / Enterprise     [⎋]  │
├─────────────────────────────────┤
│  ┌──────────────┬──────────────┐│
│  │ 📌 Fixado    │ ⬅️ Recolher  ││
│  └──────────────┴──────────────┘│
└─────────────────────────────────┘
```

### Botão Fixar

#### Não Fixado
```
┌──────────────┐
│ 📌 Fixar     │ ← Cinza, Hover: Branco/10
└──────────────┘
```

#### Fixado
```
┌──────────────┐
│ 📌 Fixado    │ ← Verde Unifique, Texto Azul
└──────────────┘
```

### Botão Recolher

#### Expandido
```
┌──────────────┐
│ ⬅️ Recolher  │ ← Cinza, Hover: Branco/10
└──────────────┘
```

#### Recolhido
```
┌────┐
│ ➡️ │ ← Apenas ícone
└────┘
```

## 🌓 Temas

### Tema Claro
```
┌─────────────────────────────────┐
│  Background: Slate 50/100       │
│  Cards: Branco                  │
│  Texto: Slate 800               │
│  Principal: Azul #004b93        │
│  Destaque: Verde #a6ce39        │
└─────────────────────────────────┘
```

### Tema Escuro
```
┌─────────────────────────────────┐
│  Background: Slate 900/800      │
│  Cards: Slate 800               │
│  Texto: Slate 100               │
│  Principal: Verde #a6ce39       │
│  Secundário: Azul adaptado      │
└─────────────────────────────────┘
```

## 🖼️ Favicon

### Aba do Navegador
```
┌─────────────────────────────────┐
│ [🏢] Console Unifique Cloud     │ ← Logo como favicon
└─────────────────────────────────┘
```

### Múltiplas Abas
```
[🏢] Console... | [🏢] Projetos... | [🏢] Dashboard...
```

## 📐 Dimensões

### Sidebar
- **Expandido**: 288px (w-72)
- **Recolhido**: 80px (w-20)
- **Transição**: 300ms ease

### Logo
- **Expandido**: 40px (h-10)
- **Recolhido**: 32px (h-8)

### Botões Rodapé
- **Altura**: 40px (p-2)
- **Gap**: 8px (gap-2)
- **Border-radius**: 6px (rounded)

### Botão Novo Projeto
- **Padding**: 12px 24px (py-3 px-6)
- **Ícone**: 20px (w-5 h-5)
- **Font-size**: 14px (text-sm)
- **Shadow**: 0 10px 15px

## 🎯 Hierarquia Visual

### Nível 1 - Mais Importante
1. Logo Unifique (topo)
2. Botão "NOVO PROJETO" (verde, destaque)
3. Projeto atual (header console)

### Nível 2 - Importante
1. Menu ativo (sidebar)
2. Estatísticas (cards)
3. Botões de ação principais

### Nível 3 - Secundário
1. Controles do rodapé
2. Informações do usuário
3. Breadcrumbs

### Nível 4 - Terciário
1. Tooltips
2. Badges
3. Metadados

## 🎨 Paleta de Cores Completa

### Cores Principais
```
Azul Unifique:  #004b93 ████████
Verde Unifique: #a6ce39 ████████
Azul Escuro:    #003262 ████████
```

### Cores de Estado
```
Sucesso:  #10b981 ████████ (Green 500)
Erro:     #ef4444 ████████ (Red 500)
Aviso:    #f59e0b ████████ (Amber 500)
Info:     #3b82f6 ████████ (Blue 500)
```

### Cores Neutras (Tema Claro)
```
Slate 50:  #f8fafc ████████
Slate 100: #f1f5f9 ████████
Slate 200: #e2e8f0 ████████
Slate 400: #94a3b8 ████████
Slate 600: #475569 ████████
Slate 800: #1e293b ████████
```

### Cores Neutras (Tema Escuro)
```
Slate 700: #334155 ████████
Slate 800: #1e293b ████████
Slate 900: #0f172a ████████
```

## 📱 Breakpoints

### Desktop (>1024px)
- Sidebar: Expandido
- Grid Projetos: 3 colunas
- Estatísticas: 4 colunas

### Tablet (768px - 1024px)
- Sidebar: Recolhido
- Grid Projetos: 2 colunas
- Estatísticas: 2 colunas

### Mobile (<768px)
- Sidebar: Recolhido
- Grid Projetos: 1 coluna
- Estatísticas: 1 coluna

## ✨ Animações

### Transições
```css
/* Sidebar */
transition: width 300ms ease;

/* Botões */
transition: all 300ms ease;

/* Hover */
transition: transform 200ms ease;

/* Modal */
transition: opacity 200ms ease;
```

### Efeitos Hover
```css
/* Botão Novo Projeto */
transform: translateY(-1px);
box-shadow: 0 20px 25px rgba(0,0,0,0.15);

/* Cards de Projeto */
border-color: #a6ce39;
box-shadow: 0 10px 15px rgba(0,0,0,0.1);

/* Links Sidebar */
background: rgba(255,255,255,0.1);
color: #a6ce39;
```

---

**Versão**: 2.5.2  
**Data**: 05/03/2026  
**Servidor**: http://localhost:8080  
**Status**: ✅ Todas as mudanças visuais implementadas

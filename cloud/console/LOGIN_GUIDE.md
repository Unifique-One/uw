# Guia da Nova Tela de Login - Console Unifique Cloud

## 🎨 Layout Implementado

### Estrutura Visual

```
┌─────────────────────────────────────────────────────────────┐
│  [Provide feedback] [Multi-session ▼] [Português ▼]  ← Topo│
│                                                             │
│  ┌──────────────┐                                          │
│  │              │                                          │
│  │  [Logo]      │         Background AI                   │
│  │              │         (Nós + Conexões)                │
│  │ Autenticação │                                          │
│  │  Unificada   │                                          │
│  │              │                                          │
│  │  Domínio     │                                          │
│  │  [ROOT]      │                                          │
│  │              │                                          │
│  │  Usuário     │                                          │
│  │  [admin...]  │                                          │
│  │              │                                          │
│  │  Senha       │                                          │
│  │  [••••••]    │                                          │
│  │              │                                          │
│  │  [ENTRAR →]  │                                          │
│  │              │                                          │
│  └──────────────┘                                          │
│  ← Lado Esquerdo                                           │
└─────────────────────────────────────────────────────────────┘
```

## 📐 Especificações

### Card de Login (Lado Esquerdo)

#### Posicionamento
- **Posição**: Lado esquerdo da tela
- **Largura**: 480px
- **Altura**: 100vh (altura total)
- **Alinhamento**: Centralizado verticalmente
- **Padding**: 2rem

#### Estilo do Card
```css
Background: rgba(15, 23, 42, 0.95)
Backdrop Blur: 20px
Border: 1px solid rgba(126, 161, 255, 0.15)
Border Radius: 0.75rem
Padding: 2.5rem 2rem
Shadow: 0 20px 60px rgba(0, 0, 0, 0.5)
```

### Logo
- **Localização**: `/public/img/logo_unifique.png`
- **Tamanho**: 4rem (64px) de altura
- **Posição**: Centralizada no topo do card
- **Margin Bottom**: 2rem

### Título
- **Texto**: "Autenticação Unificada"
- **Cor**: Branco
- **Tamanho**: 1.5rem (24px)
- **Peso**: 700 (Bold)
- **Alinhamento**: Centro

### Subtítulo
- **Texto**: "Rede Privada de Alta Performance"
- **Cor**: rgba(147, 197, 253, 0.8) (Azul claro)
- **Tamanho**: 0.875rem (14px)
- **Alinhamento**: Centro

### Campos de Formulário

#### Labels
```css
Color: rgba(147, 197, 253, 0.9)
Font Size: 0.625rem (10px)
Font Weight: 700
Letter Spacing: 0.05em
Text Transform: Uppercase
```

#### Inputs
```css
Background: rgba(30, 41, 59, 0.5)
Border: 1px solid rgba(126, 161, 255, 0.25)
Border Radius: 0.5rem
Color: White
Padding: 0.875rem 1rem
Font Size: 0.875rem

Focus:
  Background: rgba(30, 41, 59, 0.7)
  Border Color: #a6ce39
  Box Shadow: 0 0 0 3px rgba(166, 206, 57, 0.1)
```

### Botão de Submit
```css
Background: linear-gradient(135deg, #a6ce39 0%, #8ab02d 100%)
Color: #0f172a
Font Weight: 700
Font Size: 0.75rem
Text Transform: Uppercase
Letter Spacing: 0.05em
Padding: 1rem 1.5rem
Border Radius: 0.5rem

Hover:
  Background: linear-gradient(135deg, #95ba33 0%, #7a9926 100%)
  Transform: translateY(-2px)
  Box Shadow: 0 10px 30px rgba(166, 206, 57, 0.3)
```

## 🔝 Menu Superior (Topo Direito)

### Posicionamento
- **Posição**: Absolute
- **Top**: 1.5rem
- **Right**: 2rem
- **Z-Index**: 20

### Botões do Menu
```css
Background: rgba(15, 23, 42, 0.6)
Backdrop Blur: 10px
Border: 1px solid rgba(126, 161, 255, 0.2)
Color: rgba(255, 255, 255, 0.8)
Padding: 0.5rem 1rem
Border Radius: 0.375rem
Font Size: 0.75rem
Font Weight: 500

Hover:
  Background: rgba(15, 23, 42, 0.8)
  Border Color: rgba(126, 161, 255, 0.4)
  Color: White
```

### Itens do Menu
1. **Provide feedback**
2. **Multi-session disabled ▼**
3. **Português ▼**

## 🎨 Paleta de Cores

### Card e Inputs
```css
Card Background: rgba(15, 23, 42, 0.95)
Input Background: rgba(30, 41, 59, 0.5)
Input Background (Focus): rgba(30, 41, 59, 0.7)
```

### Bordas
```css
Card Border: rgba(126, 161, 255, 0.15)
Input Border: rgba(126, 161, 255, 0.25)
Input Border (Focus): #a6ce39
Menu Border: rgba(126, 161, 255, 0.2)
```

### Texto
```css
Título: #ffffff
Subtítulo: rgba(147, 197, 253, 0.8)
Labels: rgba(147, 197, 253, 0.9)
Input Text: #ffffff
Placeholder: rgba(148, 163, 184, 0.4)
Menu Text: rgba(255, 255, 255, 0.8)
```

### Botão
```css
Background: linear-gradient(135deg, #a6ce39, #8ab02d)
Text: #0f172a
Hover: linear-gradient(135deg, #95ba33, #7a9926)
```

## 📱 Responsividade

### Desktop (>768px)
- Card: 480px de largura, lado esquerdo
- Menu: Horizontal, topo direito
- Background AI: Visível em toda a tela

### Mobile (<768px)
- Card: 100% de largura, centralizado
- Menu: Vertical, topo direito
- Padding reduzido

## 🎯 Características Minimalistas

### Simplicidade
- Apenas 3 campos de input
- 1 botão de ação
- 3 opções no menu superior
- Sem elementos desnecessários

### Foco
- Card isolado no lado esquerdo
- Background AI não compete visualmente
- Hierarquia clara de informações

### Elegância
- Transparências sutis
- Blur effects
- Gradientes suaves
- Transições animadas

## 🔧 Funcionalidades

### Campos
1. **Domínio**: Padrão "ROOT"
2. **Usuário**: Padrão "admin_unifique"
3. **Senha**: Padrão "unifique@2024"

### Estados
- **Normal**: Campos vazios/preenchidos
- **Focus**: Borda verde, glow sutil
- **Loading**: Botão desabilitado, texto "AUTENTICANDO..."
- **Hover**: Botão eleva, menu destaca

### Validação
- Usuário: Required
- Senha: Required, type="password"
- Submit: Desabilitado durante loading

## 🎨 Efeitos Visuais

### Backdrop Blur
- Card: 20px
- Menu: 10px
- Cria efeito glassmorphism

### Shadows
- Card: 0 20px 60px rgba(0, 0, 0, 0.5)
- Botão (hover): 0 10px 30px rgba(166, 206, 57, 0.3)

### Transitions
- Todos os elementos: 0.3s ease
- Suaves e profissionais

## 📊 Comparação

### Antes
```
┌─────────────────────────────────┐
│                                 │
│      [Card Centralizado]        │
│                                 │
│  Background AI em toda tela     │
└─────────────────────────────────┘
```

### Agora
```
┌─────────────────────────────────┐
│  [Menu]                    ← Topo│
│  [Card]    Background AI        │
│  ← Esquerda                     │
└─────────────────────────────────┘
```

## ✅ Checklist de Implementação

- [x] Card posicionado no lado esquerdo
- [x] Logo oficial da Unifique
- [x] Menu superior direito
- [x] 3 opções no menu (Feedback, Multi-session, Idioma)
- [x] Design minimalista
- [x] Tons de azul escuro
- [x] Backdrop blur
- [x] Transições suaves
- [x] Responsivo
- [x] Estados de hover/focus
- [x] Loading state

## 🚀 Como Testar

1. Acesse: `http://localhost:8080/login`
2. Observe:
   - Card no lado esquerdo
   - Menu no topo direito
   - Background AI ao fundo
   - Logo oficial no card
3. Interaja:
   - Hover nos botões do menu
   - Focus nos inputs (borda verde)
   - Hover no botão submit (eleva)
   - Submit (loading state)

---

**Versão**: 2.5.4  
**Data**: 05/03/2026  
**Status**: ✅ Layout minimalista implementado  
**Logo**: `/public/img/logo_unifique.png`

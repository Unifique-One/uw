<div align="center">
  <img src="./public/img/logo_unifique.png" alt="Unifique Cloud Logo" width="200"/>
  
  # Console Unifique Cloud
  
  <p align="center">
    <strong>Plataforma de Gerenciamento de Infraestrutura Cloud</strong>
  </p>
  
  <p align="center">
    <img src="https://img.shields.io/badge/Nuxt-3.21.1-00DC82?style=for-the-badge&logo=nuxt.js&logoColor=white" alt="Nuxt 3"/>
    <img src="https://img.shields.io/badge/Vue-3.5.29-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white" alt="Vue 3"/>
    <img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
    <img src="https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind"/>
  </p>
  
  <p align="center">
    <a href="#sobre-o-projeto">Sobre</a> •
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#screenshots">Screenshots</a> •
    <a href="#roadmap">Roadmap</a>
  </p>
</div>

---

## Sobre o Projeto

**Console Unifique Cloud** é uma interface moderna e minimalista para gerenciamento de infraestrutura cloud, oferecendo controle completo sobre recursos de computação, armazenamento, rede e muito mais.

### Design System

**Cores Primárias:**
- Unifique Blue: `#212492`
- Unifique Green: `#a6ce39`
- Dark Background: `#0a0e1a`

**Filosofia:** Minimalismo, alta performance e experiência do usuário excepcional

---

## Features

### Autenticação & Segurança
- Sistema de login unificado
- Gerenciamento de projetos multi-tenant
- Controle de acesso baseado em roles (RBAC)
- Gerenciamento de chaves SSH

### Compute (Virtual Machines)
- Deploy de VMs com templates personalizados
- Controle de lifecycle (start, stop, reboot)
- Redimensionamento dinâmico
- Reset de senhas
- Console VNC integrado

### Storage
- Object Storage S3 compatível
- Block Storage com snapshots
- Gerenciamento de volumes

### Networking
- VPC e redes isoladas
- Firewall rules
- Load Balancers
- Port Forwarding

### IAM & Access Control
- Gerenciamento de usuários
- API Keys
- Contas e domínios
- Roles e permissões

### Infrastructure
- Zonas e Pods
- Hosts e Storage Pools
- Monitoramento de recursos

### Configurações
- Perfil de usuário
- Gerenciamento de SSH Keys
- Temas (claro/escuro)
- Preferências de conta

---

## Tech Stack

### Frontend Framework
- **Nuxt 3** (v3.21.1) - Framework Vue.js full-stack
- **Vue 3** (v3.5.29) - Progressive JavaScript Framework
- **TypeScript** - Tipagem estática

### UI & Styling
- **Nuxt UI** - Componentes UI prontos
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide Icons** - Ícones modernos e minimalistas

### State Management
- **Pinia** - Store pattern para Vue 3

### Build & Dev Tools
- **Vite** (v7.3.1) - Build tool ultra-rápido
- **Nitro** (v2.13.1) - Server engine

### Deployment
- **Node.js** - Runtime JavaScript
- **PM2** - Process manager para produção

---

## Getting Started

### Pré-requisitos

```bash
node >= 18.0.0
npm >= 9.0.0
```

### Instalação

```bash
# Clone o repositório
git clone https://github.com/rsdenck/console-unifique.git

# Entre no diretório
cd console-unifique

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env
```

### Desenvolvimento

```bash
# Inicie o servidor de desenvolvimento
npm run dev

# Acesse http://localhost:8080
```

### Build para Produção

```bash
# Build da aplicação
npm run build

# Preview do build
npm run preview

# Deploy
npm run start
```

---

## Screenshots

### Tela de Login
![Login Screen](./docs/screenshots/login.png)

*Interface de autenticação com efeito neural network animado*

### Gerenciamento de Projetos
![Projects Management](./docs/screenshots/projects.png)

*Seleção e criação de projetos*

### Dashboard
![Dashboard Overview](./docs/screenshots/dashboard.png)

*Visão geral da infraestrutura*

### Virtual Machines
![VM Management](./docs/screenshots/instances.png)

*Gerenciamento completo de VMs*

### Configurações de Conta
![Account Settings](./docs/screenshots/settings.png)

*Perfil, SSH Keys e segurança*

---

## Roadmap

Veja o [Roadmap completo](./road/roadmap.md) para detalhes sobre features planejadas.

**Versão Atual:** v0.1.0-alpha

**Próximas Releases:**

- **v0.2.0** - Integração com API Cloud
- **v0.3.0** - Integração com S3 (Ceph)
- **v0.4.0** - Monitoramento e métricas
- **v1.0.0** - Release de produção

---

## Estrutura do Projeto

```
console-unifique/
├── .github/
│   └── workflows/          # GitHub Actions
├── assets/
│   └── css/               # Estilos globais
├── components/
│   └── console/           # Componentes da console
├── composables/           # Composables Vue
├── layouts/               # Layouts Nuxt
├── middleware/            # Middleware de rotas
├── pages/                 # Páginas da aplicação
│   ├── compute/          # VMs e compute
│   ├── storage/          # Storage
│   ├── network/          # Networking
│   ├── iam/              # IAM
│   ├── infra/            # Infrastructure
│   └── settings/         # Configurações
├── public/               # Arquivos estáticos
├── stores/               # Pinia stores
├── road/                 # Roadmap e documentação
└── nuxt.config.ts        # Configuração Nuxt
```

---

## Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

---

## Licença

Este projeto é proprietário da **Unifique Telecomunicações**.

---

## Time

Desenvolvido pela equipe Unifique Cloud

---

## Suporte

- Email: suporte@unifique.cloud
- Website: https://unifique.cloud
- Documentação: https://docs.unifique.cloud

---

<div align="center">
  <p>
    <strong>Console Unifique Cloud</strong> - Infraestrutura Cloud de Alta Performance
  </p>
  <p>
    <sub>Built with Nuxt 3 • Vue 3 • TypeScript • Tailwind CSS</sub>
  </p>
</div>

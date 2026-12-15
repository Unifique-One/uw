# Guia Rápido - Console Unifique Cloud

## 🚀 Início Rápido

### 1. Instalar Dependências

```bash
npm install
```

### 2. Iniciar Servidor de Desenvolvimento

```bash
npm run dev
```

O servidor estará disponível em: `http://localhost:3000`

### 3. Fazer Login

Use as credenciais de teste:

```
Domínio: ROOT
Usuário: admin_unifique
Senha: cloud@2024
```

## 📁 Estrutura de Navegação

Após o login, você terá acesso a:

### Dashboard (`/dashboard`)
- Visão geral da infraestrutura
- Estatísticas de recursos
- Capacidade de CPU, memória, storage
- Jobs assíncronos em execução

### Compute (`/compute/*`)
- **Instâncias**: Gerenciar VMs (ligar, desligar, reiniciar)
- **Templates**: Imagens e ISOs (em integração)

### Storage (`/storage/*`)
- **Buckets S3**: Gerenciar object storage (Ceph)
- **Volumes**: Block storage e snapshots

### Network (`/network/*`)
- **VPC**: Redes virtuais privadas
- **Firewall**: Regras de segurança
- **Load Balancers**: (em integração)

### Infrastructure (`/infra/*`)
- **Zones**: Visualizar zonas, pods e clusters
- **Hosts**: Hosts físicos (em integração)

## 🎨 Identidade Visual

A console usa a identidade visual da Unifique:

- **Azul Unifique**: `#004b93` (cor principal)
- **Verde Unifique**: `#a6ce39` (ações e destaques)
- **Azul Escuro**: `#003262` (elementos secundários)

## 🔧 Desenvolvimento

### Adicionar Nova Página

1. Criar arquivo em `pages/` seguindo a estrutura de rotas
2. Adicionar link no `components/console/Sidebar.vue`
3. Adicionar título no `components/console/Header.vue`

Exemplo:

```vue
<!-- pages/minha-pagina.vue -->
<template>
  <div class="space-y-6">
    <h1>Minha Página</h1>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})
</script>
```

### Adicionar Nova Store

```typescript
// stores/minha-store.ts
import { defineStore } from 'pinia'

export const useMinhaStore = defineStore('minha-store', {
  state: () => ({
    dados: []
  }),
  
  actions: {
    async fetchDados() {
      // Implementar lógica
    }
  }
})
```

## 📦 Build para Produção

```bash
# Gerar build otimizada
npm run build

# Preview da build
npm run preview
```

## 🔌 Integração com APIs

Para integrar com APIs reais, edite os arquivos em `stores/`:

```typescript
// Exemplo: stores/compute.ts
async fetchInstances() {
  this.loading = true
  try {
    // Substituir por chamada real à API Cloud
    const response = await fetch('/api/cloud/listVirtualMachines')
    this.instances = await response.json()
  } catch (error) {
    console.error('Erro ao buscar instâncias:', error)
  } finally {
    this.loading = false
  }
}
```

## 🎯 Próximos Passos

1. Integrar com API
2. Integrar com Ceph S3 (RGW)
3. Integrar com PowerDNS API
4. Implementar WebSocket para updates em tempo real
5. Adicionar testes unitários e E2E

## 📝 Notas

- Todos os dados atualmente são mockados para demonstração
- A autenticação é simulada (não há validação real)
- As ações (start, stop, delete) são simuladas localmente

## 🆘 Suporte

Para dúvidas ou problemas:
1. Verifique o console do navegador para erros
2. Verifique o terminal onde o servidor está rodando
3. Consulte a documentação do Nuxt 3: https://nuxt.com

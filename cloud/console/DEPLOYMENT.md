# Guia de Deploy - Console Unifique Cloud

## 🚀 Console está rodando!

**URL Local**: http://localhost:8080/

**Credenciais de Teste**:
- Domínio: `ROOT`
- Usuário: `admin_unifique`
- Senha: `cloud@2024`

## 📋 Status Atual

✅ Servidor Nuxt rodando na porta 8080
✅ Todos os componentes carregados
✅ Ícones Lucide instalados
✅ Tailwind CSS configurado
✅ Pinia stores funcionando

## 🎨 Páginas Disponíveis

### Autenticação
- `/login` - Tela de login com identidade Unifique

### Dashboard
- `/dashboard` - Visão geral da infraestrutura

### IAM (Identity & Access Management)
- `/iam/users` - Usuários e API Keys
- `/iam/accounts` - Contas e Domínios
- `/iam/roles` - RBAC e Roles

### Compute
- `/compute/instances` - Gerenciamento de VMs
- `/compute/templates` - Templates e ISOs

### Storage
- `/storage/buckets` - Unifique S3 (Ceph)
- `/storage/volumes` - Volumes e Snapshots

### Network
- `/network/vpc` - VPC e Subnets
- `/network/firewall` - Regras de Firewall
- `/network/loadbalancers` - Load Balancers

### DNS
- `/dns/zones` - PowerDNS Zones

### Infrastructure
- `/infra/zones` - Zones, Pods e Clusters
- `/infra/hosts` - Hosts e Storage Pools

## 🔧 Comandos Úteis

```bash
# Parar o servidor
# Pressione Ctrl+C no terminal

# Reiniciar o servidor
npm run dev

# Build para produção
npm run build

# Preview da build de produção
npm run preview

# Verificar erros de lint
npm run lint

# Atualizar dependências
npm update
```

## 🌐 Deploy em Produção

### 1. Build da Aplicação

```bash
npm run build
```

### 2. Deploy com Node.js

```bash
# Após o build
node .output/server/index.mjs
```

### 3. Deploy com PM2

```bash
# Instalar PM2
npm install -g pm2

# Iniciar aplicação
pm2 start .output/server/index.mjs --name unifique-console

# Salvar configuração
pm2 save

# Configurar para iniciar no boot
pm2 startup
```

### 4. Deploy com Docker

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY .output .output

ENV HOST=0.0.0.0
ENV PORT=8080

EXPOSE 8080

CMD ["node", ".output/server/index.mjs"]
```

```bash
# Build da imagem
docker build -t unifique-console .

# Executar container
docker run -p 8080:8080 unifique-console
```

### 5. Deploy com Nginx (Reverse Proxy)

```nginx
server {
    listen 80;
    server_name console.unifique.cloud;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 🔐 Configuração de Segurança

### Variáveis de Ambiente

Crie um arquivo `.env` baseado no `.env.example`:

```bash
cp .env.example .env
```

Edite o `.env` com suas credenciais reais.

### HTTPS

Para produção, sempre use HTTPS:

```bash
# Com Certbot (Let's Encrypt)
sudo certbot --nginx -d console.unifique.cloud
```

## 🔌 Integração com APIs

Para integrar com as APIs reais, edite os arquivos em `stores/`:

### API

```typescript
// stores/compute.ts
async fetchInstances() {
  const config = useRuntimeConfig()
  const response = await $fetch(`${config.public.cloudApiUrl}`, {
    params: {
      command: 'listVirtualMachines',
      apikey: config.cloudApiKey,
      // ... outros parâmetros
    }
  })
  this.instances = response.listvirtualmachinesresponse.virtualmachine
}
```

### Ceph S3 API

```typescript
// stores/storage.ts
import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3'

async fetchBuckets() {
  const config = useRuntimeConfig()
  const s3Client = new S3Client({
    endpoint: config.public.cephS3Endpoint,
    credentials: {
      accessKeyId: config.cephAccessKey,
      secretAccessKey: config.cephSecretKey
    }
  })
  
  const command = new ListBucketsCommand({})
  const response = await s3Client.send(command)
  this.buckets = response.Buckets
}
```

## 📊 Monitoramento

### Logs

```bash
# Ver logs em tempo real
pm2 logs unifique-console

# Ver logs do Nuxt
tail -f .output/server/logs/nuxt.log
```

### Performance

```bash
# Analisar bundle size
npm run build -- --analyze
```

## 🐛 Troubleshooting

### Porta 8080 já em uso

```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8080 | xargs kill -9
```

### Erro de módulos não encontrados

```bash
# Limpar cache e reinstalar
rm -rf node_modules .nuxt .output
npm install
```

### Problemas com ícones

```bash
# Reinstalar pacote de ícones
npm install -D @iconify-json/lucide
```

## 📈 Próximos Passos

1. ✅ Console funcionando localmente
2. ⏳ Integrar com API
3. ⏳ Integrar com Ceph S3 API
4. ⏳ Integrar com PowerDNS API
5. ⏳ Implementar autenticação real
6. ⏳ Adicionar WebSocket para updates em tempo real
7. ⏳ Implementar testes E2E
8. ⏳ Deploy em produção

## 📞 Suporte

Para problemas ou dúvidas:
- Verifique os logs do servidor
- Consulte a documentação do Nuxt: https://nuxt.com
- Verifique o console do navegador (F12)

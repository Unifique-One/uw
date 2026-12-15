# Guia de Funcionalidades - Console Unifique Cloud v2.5.1

## 🎯 Visão Geral

A Console Unifique Cloud agora possui um fluxo completo de autenticação, gerenciamento de projetos e acesso à console com suporte a temas claro e escuro.

## 🔐 1. Autenticação

### Tela de Login
- **Logo Oficial**: Logo Unifique centralizada
- **Campos**:
  - Domínio (padrão: ROOT)
  - Usuário/API Key
  - Senha/Secret Key
- **Credenciais de Teste**:
  ```
  Domínio: ROOT
  Usuário: admin_unifique
  Senha: cloud@2024
  ```

### Após Login
- Redirecionamento automático para página de Projetos
- Sessão mantida no navegador

## 📁 2. Gerenciamento de Projetos

### Página de Projetos (`/projects`)

#### Estatísticas no Topo
- Total de Projetos
- Projetos Ativos
- Total de Recursos
- Custo Mensal Estimado

#### Listagem de Projetos
Cada card de projeto exibe:
- Nome do projeto
- ID único
- Domínio
- Status (Active/Suspended/Terminated)
- Número de recursos
- Botão "Acessar Console"

#### Criar Novo Projeto
1. Clique em "Novo Projeto" ou no card com "+"
2. Preencha o formulário:
   - **Nome**: Nome descritivo do projeto
   - **Descrição**: Propósito do projeto (opcional)
   - **Domínio**: Domínio Cloud (padrão: ROOT)
3. Clique em "Criar Projeto"
4. Você será redirecionado automaticamente para a console

#### Acessar Projeto Existente
- Clique em qualquer card de projeto
- Você será levado ao dashboard da console
- O projeto selecionado aparecerá no header

## 🎨 3. Sistema de Temas

### Alternar Tema

#### Método 1: Via Sidebar
1. Na console, clique no ícone de paleta (🎨) no sidebar
2. Selecione "Tema Claro" ou "Tema Escuro"
3. A mudança é aplicada instantaneamente

#### Método 2: Via Página de Projetos
- Clique no ícone de sol/lua no header

### Características dos Temas

#### Tema Claro (Padrão)
- **Cor Principal**: Azul Unifique (#004b93)
- **Cor de Destaque**: Verde Unifique (#a6ce39)
- **Background**: Slate 50/100
- **Cards**: Branco
- **Ideal para**: Ambientes bem iluminados

#### Tema Escuro
- **Cor Principal**: Verde Unifique (#a6ce39)
- **Cor Secundária**: Azul adaptado
- **Background**: Slate 900/800
- **Cards**: Slate 800
- **Ideal para**: Trabalho noturno, redução de cansaço visual

### Persistência
- A preferência de tema é salva automaticamente
- Mantém-se entre sessões
- Sincroniza em todas as páginas

## 📱 4. Sidebar Recolhível

### Controles do Sidebar

#### Botão Recolher/Expandir
- **Localização**: Topo do sidebar (quando expandido)
- **Ícone**: Painel com seta
- **Função**: Alterna entre modo expandido e recolhido

#### Botão Fixar/Desafixar
- **Localização**: Logo abaixo do botão de recolher
- **Estados**:
  - 🟢 **Verde (Fixado)**: Sidebar permanece sempre visível
  - ⚪ **Cinza (Não Fixado)**: Sidebar pode auto-recolher

### Modos de Visualização

#### Modo Expandido (Padrão)
- Largura: 288px (72 * 4)
- Mostra ícones + texto
- Mostra cabeçalhos de seção
- Mostra informações do usuário completas

#### Modo Recolhido
- Largura: 80px (20 * 4)
- Mostra apenas ícones
- Tooltips ao passar o mouse
- Logo centralizada
- Informações essenciais

### Comportamento Responsivo
- **Desktop (>1024px)**: Expandido por padrão, fixado
- **Tablet/Mobile (<1024px)**: Recolhido por padrão, não fixado

## 🗂️ 5. Navegação na Console

### Estrutura de Menu

#### 📊 Dashboard
- **Visão Geral**: Estatísticas e capacidade da infraestrutura

#### 🔐 IAM & Acesso
- **Usuários & API Keys**: Gerenciamento de usuários
- **Contas & Domínios**: Estrutura organizacional
- **RBAC & Roles**: Controle de acesso baseado em funções

#### 🖥 Compute
- **Instâncias VM**: Gerenciar máquinas virtuais
  - Listar, criar, iniciar, parar, reiniciar
  - Ver detalhes de CPU, RAM, IP, uptime
- **Templates & ISOs**: Imagens do sistema

#### 💾 Storage & Ceph
- **Unifique S3 (Ceph)**: Object storage
  - Gerenciar buckets
  - Ver estatísticas de uso
- **Volumes & Snapshots**: Block storage
  - Criar, anexar, desanexar volumes
  - Gerenciar snapshots

#### 🌐 Networking & DNS
- **VPC & Subnets**: Redes virtuais privadas
- **Firewall Rules**: Regras de segurança
- **Load Balancers**: Balanceamento de carga
- **DNS (PowerDNS)**: Gerenciamento de DNS

#### 🏗 Infraestrutura
- **Zones & Pods**: Arquitetura de zonas
  - Visualizar pods, clusters, storage pools
- **Hosts & Pools**: Hosts físicos

#### ⚙️ Configurações
- **Tema**: Alternar entre claro e escuro

### Indicadores Visuais

#### Menu Ativo
- Background: Branco semi-transparente
- Cor do texto: Verde Unifique
- Transição suave

#### Hover
- Background: Branco semi-transparente (10%)
- Cursor: Pointer

## 👤 6. Informações do Usuário

### No Sidebar (Footer)
- **Avatar**: Inicial do usuário em círculo verde
- **Nome**: Username completo
- **Domínio**: Domínio + tipo de conta
- **Async Jobs**: Contador de jobs ativos
- **Botão Logout**: Sair da console

### No Header da Console
- **Projeto Atual**: Nome do projeto selecionado
- **Faturamento**: Custo mensal estimado
- **Notificações**: Sino com badge de contagem
- **Busca**: Ícone de pesquisa

## 🎯 7. Fluxo de Trabalho Recomendado

### Primeiro Acesso
1. **Login** → Insira credenciais
2. **Projetos** → Crie seu primeiro projeto
3. **Console** → Acesso automático ao dashboard
4. **Configurar Tema** → Escolha claro ou escuro
5. **Explorar** → Navegue pelas seções

### Uso Diário
1. **Login** → Autenticação
2. **Selecionar Projeto** → Escolha o projeto de trabalho
3. **Trabalhar** → Use as funcionalidades da console
4. **Alternar Projetos** → Volte para `/projects` quando necessário

### Múltiplos Projetos
1. Crie projetos separados para:
   - Produção
   - Desenvolvimento
   - Homologação
   - Testes
2. Alterne entre eles conforme necessário
3. Cada projeto mantém seus próprios recursos

## ⌨️ 8. Atalhos e Dicas

### Navegação Rápida
- **Sidebar Recolhido**: Clique nos ícones para navegar
- **Breadcrumbs**: Use o header para ver onde está
- **Voltar para Projetos**: Clique no logo ou navegue para `/projects`

### Produtividade
- **Fixe o Sidebar**: Se você usa muito a console
- **Recolha o Sidebar**: Para mais espaço de trabalho
- **Tema Escuro**: Para trabalho prolongado

### Organização
- **Nomeie Projetos Claramente**: Use nomes descritivos
- **Use Descrições**: Documente o propósito de cada projeto
- **Separe Ambientes**: Crie projetos distintos por ambiente

## 🔧 9. Configurações Avançadas

### Personalização
- Tema (Claro/Escuro)
- Sidebar (Fixado/Não Fixado)
- Sidebar (Expandido/Recolhido)

### Preferências Salvas
- Tema escolhido
- Estado do sidebar (em desenvolvimento)
- Último projeto acessado (em desenvolvimento)

## 📊 10. Estatísticas e Monitoramento

### Dashboard
- Total de instâncias
- Uso de storage S3
- Throughput de rede
- Projetos ativos

### Capacidade
- CPU (Cores)
- Memória (GB)
- Storage Local (TB)
- Storage Ceph (TB)
- IPs Públicos
- GPUs

### Async Jobs
- Jobs em execução
- Progresso em tempo real
- Comandos sendo executados

## 🚀 11. Próximas Funcionalidades

### Em Desenvolvimento
- [ ] Edição de projetos
- [ ] Exclusão de projetos
- [ ] Filtros e busca
- [ ] Temas personalizados
- [ ] Preferências de usuário
- [ ] Notificações em tempo real
- [ ] Multi-idioma (PT/EN)
- [ ] Integração com APIs reais
- [ ] WebSocket para updates
- [ ] Audit logs

## 📞 12. Suporte

### Problemas Comuns

#### Não consigo fazer login
- Verifique as credenciais
- Confirme que o servidor está rodando
- Limpe o cache do navegador

#### Sidebar não aparece
- Verifique se está em uma rota da console
- Tente recarregar a página
- Verifique o console do navegador (F12)

#### Tema não muda
- Limpe o cache do navegador
- Verifique se o JavaScript está habilitado
- Tente em modo anônimo

#### Projeto não carrega
- Verifique se você selecionou um projeto
- Volte para `/projects` e selecione novamente
- Faça logout e login novamente

### Logs e Debug
- Abra o console do navegador (F12)
- Verifique a aba "Console" para erros
- Verifique a aba "Network" para requisições
- Reporte problemas com screenshots

## 🎓 13. Melhores Práticas

### Segurança
- Faça logout ao terminar
- Não compartilhe credenciais
- Use senhas fortes
- Revise permissões regularmente

### Organização
- Nomeie recursos claramente
- Use tags e descrições
- Mantenha projetos organizados
- Documente mudanças importantes

### Performance
- Feche abas não utilizadas
- Limpe recursos não usados
- Monitore uso de recursos
- Otimize configurações

---

**Versão**: 2.5.1  
**Última Atualização**: 05/03/2026  
**Suporte**: console@unifique.cloud

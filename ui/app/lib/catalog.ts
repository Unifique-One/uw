export type AppItem = {
  id: string;
  name: string;
  fullName: string;
  route: string;
  icon: string;
  category: string;
  backend: string;
  featured: boolean;
  desc: string;
};

export const APPS: AppItem[] = [
  { id: 'mail', name: 'Mail', fullName: 'UW Mail', route: '/mail', icon: '/icons/uw-mail.svg', category: 'Comunicação', backend: 'E-mail', featured: true, desc: 'E-mail corporativo seguro com JMAP/IMAP e antispam integrado.' },
  { id: 'meet', name: 'Meet', fullName: 'UW Meet', route: '/meet', icon: '/icons/uw-meet.svg', category: 'Comunicação', backend: 'Vídeo', featured: true, desc: 'Videoconferências em alta definição hospedadas no cluster Unifique.' },
  { id: 'chat', name: 'Chat', fullName: 'UW Chat', route: '/chat', icon: '/icons/uw-chat.svg', category: 'Comunicação', backend: 'Mensagens', featured: true, desc: 'Mensagens instantâneas, canais por equipe e criptografia ponta a ponta.' },
  { id: 'calendar', name: 'Calendar', fullName: 'UW Calendar', route: '/calendar', icon: '/icons/uw-calendar.svg', category: 'Produtividade', backend: 'Agenda', featured: true, desc: 'Agendas compartilhadas, reservas de salas e sincronização automática.' },
  { id: 's3', name: 'UW S3', fullName: 'UW S3', route: '/s3', icon: '/icons/uw-s3.svg', category: 'Arquivos & Office', backend: 'Dell ECS', featured: true, desc: 'Gerencie buckets, objetos e configurações do serviço S3 contratado na Unifique.' },
  { id: 'drive', name: 'Drive', fullName: 'UW Drive', route: '/drive', icon: '/icons/uw-drive.png', category: 'Arquivos & Office', backend: 'Arquivos', featured: true, desc: 'Armazenamento corporativo em nuvem privada com controle granular RBAC.' },
  { id: 'docs', name: 'Docs', fullName: 'UW Docs', route: '/docs', icon: '/icons/uw-docs.svg', category: 'Arquivos & Office', backend: 'Documentos', featured: true, desc: 'Edição colaborativa de documentos de texto em tempo real.' },
  { id: 'sheets', name: 'Sheets', fullName: 'UW Sheets', route: '/sheets', icon: '/icons/uw-sheets.svg', category: 'Arquivos & Office', backend: 'Planilhas', featured: true, desc: 'Planilhas avançadas, fórmulas e análise de dados corporativos.' },
  { id: 'slides', name: 'Slides', fullName: 'UW Slides', route: '/slides', icon: '/icons/uw-slides.svg', category: 'Arquivos & Office', backend: 'Apresentações', featured: true, desc: 'Apresentações executivas com templates oficiais Unifique.' },
  { id: 'tasks', name: 'Tasks', fullName: 'UW Tasks', route: '/tasks', icon: '/icons/uw-tasks.svg', category: 'Gestão', backend: 'Workspace', featured: true, desc: 'Listas de tarefas pessoais e checklists integrados ao e-mail.' },
  { id: 'projects', name: 'Projects', fullName: 'UW Projects', route: '/projects', icon: '/icons/uw-projects.svg', category: 'Gestão', backend: 'Workspace', featured: true, desc: 'Quadros Kanban, sprints e acompanhamento de entregas.' },
  { id: 'ai', name: 'AI', fullName: 'UW AI', route: '/ai', icon: '/icons/uw-ai.svg', category: 'Inteligência', backend: 'IA', featured: true, desc: 'Assistente corporativo com contexto seguro dos seus documentos e e-mails.' },
  { id: 'admin', name: 'Console', fullName: 'UW Console', route: '/admin', icon: '/icons/uw-admin.svg', category: 'Administração', backend: 'Administração', featured: true, desc: 'Administração de usuários, domínios, licenças, segurança e auditoria.' },
  { id: 'contacts', name: 'Contacts', fullName: 'UW Contacts', route: '/contacts', icon: '/icons/uw-contacts.svg', category: 'Comunicação', backend: 'Contatos', featured: false, desc: 'Diretório corporativo unificado e catálogo de contatos.' },
  { id: 'forms', name: 'Forms', fullName: 'UW Forms', route: '/forms', icon: '/icons/uw-forms.svg', category: 'Produtividade', backend: 'Workspace', featured: false, desc: 'Pesquisas internas, formulários dinâmicos e coleta de respostas.' },
  { id: 'notes', name: 'Notes', fullName: 'UW Notes', route: '/notes', icon: '/icons/uw-notes.svg', category: 'Produtividade', backend: 'Workspace', featured: false, desc: 'Anotações rápidas sincronizadas entre desktop e mobile.' },
  { id: 'search', name: 'Search', fullName: 'UW Search', route: '/search', icon: '/icons/uw-search.svg', category: 'Inteligência', backend: 'Busca', featured: false, desc: 'Busca federada em todos os módulos respeitando permissões.' },
  { id: 'automate', name: 'Automate', fullName: 'UW Automate', route: '/automate', icon: '/icons/uw-automate.svg', category: 'Automação', backend: 'Automação', featured: false, desc: 'Fluxos automatizados e webhooks entre aplicativos do Workspace.' },
  { id: 'vault', name: 'Vault', fullName: 'UW Vault', route: '/vault', icon: '/icons/uw-vault.svg', category: 'Jurídico & Segurança', backend: 'Segurança', featured: false, desc: 'Cofre de senhas corporativas, chaves e retenção legal.' },
  { id: 'sign', name: 'Sign', fullName: 'UW Sign', route: '/sign', icon: '/icons/uw-sign.svg', category: 'Jurídico & Segurança', backend: 'Assinaturas', featured: false, desc: 'Assinatura eletrônica e digital de contratos com validade jurídica.' },
  { id: 'voice', name: 'Voice', fullName: 'UW Voice', route: '/voice', icon: '/icons/uw-voice.svg', category: 'Comunicação', backend: 'Voz', featured: false, desc: 'Ramal corporativo em nuvem integrado à telefonia Unifique.' },
  { id: 'bookings', name: 'Bookings', fullName: 'UW Bookings', route: '/bookings', icon: '/icons/uw-booking.svg', category: 'Produtividade', backend: 'Agenda', featured: false, desc: 'Páginas para agendamento de horários internos e externos.' },
  { id: 'whiteboard', name: 'Whiteboard', fullName: 'UW Whiteboard', route: '/whiteboard', icon: '/icons/uw-whiteboard.svg', category: 'Produtividade', backend: 'Workspace', featured: false, desc: 'Quadro colaborativo visual para ideias e workshops.' },
];
export const FEATURED = APPS.filter(a => a.featured);
export const CATEGORIES = [...new Set(APPS.map(a => a.category))];

// Regra de negócio: no plano gratuito o usuário acessa apenas estes apps
// (UW Meet com limite de 10 min de vídeo). Demais exigem plano pago.
const FREE_APP_IDS = new Set(['meet', 'calendar', 'docs', 'notes']);
export function isFreeApp(id: string): boolean {
  return FREE_APP_IDS.has(id);
}

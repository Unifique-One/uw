export type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthly: number | null;
  annual: number | null;
  featured?: boolean;
  cta: string;
  ctaHref: string;
  highlight: string;
  features: string[];
};

export const PLANS: Plan[] = [
  {
    id: "gratuito",
    name: "UW Gratuito",
    tagline: "Comece grátis: Notes, Meet (10 min), Calendar e Docs",
    monthly: 0,
    annual: 0,
    highlight: "Acesso gratuito",
    cta: "Criar conta grátis",
    ctaHref: "/signup",
    features: [
      "UW Notes (anotações rápidas)",
      "UW Meet (reuniões de até 10 minutos)",
      "UW Calendar (agenda compartilhada)",
      "UW Docs (documentos)",
      "Conta grátis para a organização",
    ],
  },
  {
    id: "essencial",
    name: "UW Essencial",
    tagline: "E-mail e agenda seguros para começar",
    monthly: 24.9,
    annual: 19.9,
    highlight: "50 GB por usuário",
    cta: "Começar agora",
    ctaHref: "/signup",
    features: [
      "UW Mail corporativo seguro",
      "UW Calendar e agendamentos",
      "UW Contacts (catálogo corporativo)",
      "50 GB de armazenamento por usuário",
      "UW Docs (editor de documentos)",
      "1 domínio personalizado",
      "Suporte por e-mail",
    ],
  },
  {
    id: "profissional",
    name: "UW Profissional",
    tagline: "A suíte completa para equipes e empresas",
    monthly: 49.9,
    annual: 39.9,
    featured: true,
    highlight: "1 TB por usuário",
    cta: "Escolher Profissional",
    ctaHref: "/signup",
    features: [
      "Tudo do UW Essencial, mais:",
      "1 TB de armazenamento por usuário",
      "UW Meet (videoconferências, 100 participantes)",
      "UW Chat (mensagens de equipe)",
      "UW Drive (arquivos e compartilhamento)",
      "UW Tasks e UW Projects",
      "UW Vault (gerenciador de senhas)",
      "5 domínios personalizados",
    ],
  },
  {
    id: "premium",
    name: "UW Premium",
    tagline: "Produtividade máxima com assistente de IA",
    monthly: 74.9,
    annual: 59.9,
    highlight: "3 TB + UW AI",
    cta: "Escolher Premium",
    ctaHref: "/signup",
    features: [
      "Tudo do UW Profissional, mais:",
      "3 TB de armazenamento por usuário",
      "UW AI (assistente de IA privado)",
      "UW Meet com 250 participantes",
      "UW Sign (assinaturas eletrônicas)",
      "Políticas de retenção de dados",
      "10 domínios personalizados",
    ],
  },
  {
    id: "empresarial",
    name: "UW Empresarial",
    tagline: "Soluções sob medida para grandes organizações",
    monthly: null,
    annual: null,
    highlight: "Sob consulta",
    cta: "Falar com vendas",
    ctaHref: "/admin",
    features: [
      "Todos os serviços Unifique Workspace",
      "Armazenamento sob demanda",
      "Domínios e endereços ilimitados",
      "Gerente de conta dedicado",
      "SLA e suporte avançado",
      "Onboarding e migração assistida",
    ],
  },
];

export function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

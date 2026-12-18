"use client";
import Link from "next/link";
import { useState } from "react";

type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthly: number | null;
  annual: number | null;
  featured?: boolean;
  cta: string;
  ctaHref: string;
  features: string[];
};

const PLANS: Plan[] = [
  {
    id: "gratuito",
    name: "UW Gratuito",
    tagline: "Comece grátis: Notes, Meet (10 min), Calendar e Docs",
    monthly: 0,
    annual: 0,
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
    cta: "Começar agora",
    ctaHref: "/apps",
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
    cta: "Escolher Profissional",
    ctaHref: "/apps",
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
    cta: "Escolher Premium",
    ctaHref: "/apps",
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

function fmt(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PlanosPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="space-y-6">
      <div className="uw-card rounded-2xl p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-[var(--uw-blue)]/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-48 h-48 rounded-full bg-[var(--uw-cyan)]/10 blur-2xl pointer-events-none" />
        <div className="relative z-10">
          <span className="inline-block text-[11px] sm:text-xs font-semibold tracking-widest uppercase text-[var(--uw-accent)]">
            Planos Unifique Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--uw-brand-text)] mt-2 tracking-tight">
            Escolha o plano ideal para a sua organização
          </h1>
          <p className="text-sm text-[var(--uw-muted)] mt-2 max-w-2xl mx-auto">
            Cada cliente cria sua conta, cadastra os usuários e ativa o plano. Os aplicativos do Unifique Workspace são liberados conforme o plano contratado. Teste grátis por 14 dias, sem cartão de crédito.
          </p>

          <div className="mt-5 inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--uw-surface-3)] border border-[var(--uw-border)]">
            <button
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${!annual ? "bg-[var(--uw-surface)] text-[var(--uw-brand-text)] shadow-sm" : "text-[var(--uw-muted)]"}`}
            >
              Mensal
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${annual ? "bg-[var(--uw-surface)] text-[var(--uw-brand-text)] shadow-sm" : "text-[var(--uw-muted)]"}`}
            >
              Anual <span className="text-[var(--uw-blue)]">(-20%)</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {PLANS.map((plan) => {
          const price = annual ? plan.annual : plan.monthly;
          return (
            <div
              key={plan.id}
              className={`uw-card rounded-2xl p-5 flex flex-col relative ${plan.featured ? "border-2 border-[var(--uw-blue)] uw-card-elevated" : ""}`}
            >
              {plan.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[var(--uw-indigo)] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                  Recomendado
                </span>
              )}
              <h2 className="text-base font-bold text-[var(--uw-brand-text)]">{plan.name}</h2>
              <p className="text-[11px] text-[var(--uw-muted)] mt-1 min-h-[32px]">{plan.tagline}</p>

              <div className="mt-4 mb-4">
                {price !== null ? (
                  <div className="flex items-end gap-1">
                    <span className="text-2xl font-bold text-[var(--uw-text)]">R$ {fmt(price)}</span>
                    <span className="text-xs text-[var(--uw-muted)] mb-1">/usuário/mês</span>
                  </div>
                ) : (
                  <div className="text-2xl font-bold text-[var(--uw-text)]">Sob consulta</div>
                )}
                {price !== null && annual && (
                  <p className="text-[11px] text-[var(--uw-muted-2)] mt-1">cobrado anualmente</p>
                )}
              </div>

              <Link
                href={plan.id === "empresarial" ? "mailto:comercial@unifique.cloud" : `/signup?plano=${plan.id}`}
                className={`w-full text-center px-4 py-2.5 rounded-xl text-xs font-semibold transition mb-5 ${
                  plan.featured
                    ? "bg-[var(--uw-indigo)] hover:opacity-90 text-white"
                    : plan.id === "empresarial"
                      ? "bg-[var(--uw-brand)] hover:opacity-90 text-white"
                      : "bg-[var(--uw-surface-3)] hover:bg-[var(--uw-border)] text-[var(--uw-brand-text)]"
                }`}
              >
                {plan.cta}
              </Link>

              <ul className="space-y-2.5 text-xs text-[var(--uw-text-2)]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <svg className="w-4 h-4 text-[var(--uw-cyan)] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 13 4 4L19 7" />
                    </svg>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="uw-card rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-[var(--uw-brand-text)] mb-4">Como funciona</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { step: "1", title: "Crie a conta", desc: "Cadastre sua organização e escolha o plano adequado ao tamanho da equipe." },
            { step: "2", title: "Convide os usuários", desc: "Adicione colaboradores e atribua papéis de acesso conforme o plano." },
            { step: "3", title: "Ative os aplicativos", desc: "Os apps do Unifique Workspace são liberados automaticamente para o plano." },
          ].map((s) => (
            <div key={s.step} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-[var(--uw-brand-soft)] text-[var(--uw-brand-text)] font-bold text-sm flex items-center justify-center shrink-0">
                {s.step}
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--uw-text)]">{s.title}</p>
                <p className="text-[11px] text-[var(--uw-muted)] mt-0.5">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-[11px] text-[var(--uw-muted-2)]">
        Preços por usuário/mês. Armazenamento, domínios e recursos variam conforme o plano.{" "}
        <a href="mailto:comercial@unifique.cloud" className="text-[var(--uw-accent)] hover:underline">Fale com a equipe Unifique</a>
      </p>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FEATURED } from "./lib/catalog";
import { useAuth } from "./lib/auth";

const modules = [
  { name: "Mail", href: "/mail", icon: "/icons/uw-mail.svg", desc: "E-mail corporativo" },
  { name: "Calendar", href: "/calendar", icon: "/icons/uw-calendar.svg", desc: "Agenda e eventos" },
  { name: "Drive", href: "/drive", icon: "/icons/uw-drive.png", desc: "Arquivos e pastas" },
  { name: "UW S3", href: "/s3", icon: "/icons/uw-s3.svg", desc: "Buckets e objetos no armazenamento S3 Unifique" },
  { name: "Chat", href: "/chat", icon: "/icons/uw-chat.svg", desc: "Mensagens da equipe" },
  { name: "Meet", href: "/meet", icon: "/icons/uw-meet.svg", desc: "Videoconferências" },
  { name: "Docs", href: "/docs", icon: "/icons/uw-docs.svg", desc: "Documentos online" },
];

export default function Home() {
  const [online, setOnline] = useState<boolean | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    let alive = true;
    fetch("/api/health")
      .then((r) => { if (alive) setOnline(r.ok); })
      .catch(() => { if (alive) setOnline(false); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-[var(--uw-brand)] text-white p-6 sm:p-8 shadow-[0_4px_20px_var(--uw-shadow)]">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[var(--uw-blue)]/20 blur-2xl pointer-events-none" />
        <div className="absolute right-10 -bottom-16 w-56 h-56 rounded-full bg-[var(--uw-cyan)]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-block text-[11px] sm:text-xs font-semibold tracking-widest uppercase text-[var(--uw-cyan)]">
              Seu ambiente de trabalho corporativo
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {user ? `Bem-vindo(a), ${user.name?.split(" ")[0] || "ao workspace"}` : "Unifique Workspace"}
            </h1>
            <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed max-w-xl">
              {user
                ? "Seu ambiente corporativo está pronto. Acesse os aplicativos do Workspace conforme o seu plano."
                : "Comunicação, arquivos e produtividade em um só lugar. Cada organização cria sua conta, escolhe o plano e ativa os aplicativos do Workspace."}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {user ? (
                <>
                  <Link href="/apps" className="px-5 py-2.5 rounded-xl bg-[var(--uw-cyan)] hover:opacity-90 text-[var(--uw-indigo)] font-semibold text-sm shadow-sm transition">
                    Abrir aplicativos
                  </Link>
                  <Link href="/planos" className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition">
                    Ver planos
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/signup" className="px-5 py-2.5 rounded-xl bg-[var(--uw-cyan)] hover:opacity-90 text-[var(--uw-indigo)] font-semibold text-sm shadow-sm transition">
                    Criar conta
                  </Link>
                  <Link href="/planos" className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition">
                    Conhecer os planos
                  </Link>
                  <Link href="/apps" className="px-4 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 font-medium text-sm transition">
                    Abrir aplicativos
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl p-4 min-w-[260px] backdrop-blur-[1px]">
            <p className="text-[11px] uppercase tracking-wider text-white/60 font-semibold mb-3">Seu workspace</p>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-white/75">Status do serviço</span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${online === false ? "text-amber-200" : "text-emerald-300"}`}>
                  <span className={`w-2 h-2 rounded-full ${online === false ? "bg-amber-300" : "bg-emerald-400"}`}></span>
                  {online === null ? "Verificando..." : online ? "Operacional" : "Instável"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-white/75">Conexão</span>
                <span className="text-white font-medium">Criptografada</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-semibold text-[var(--uw-brand-text)] tracking-tight">Aplicativos</h2>
          <Link href="/apps" className="text-xs font-medium text-[var(--uw-accent)] hover:underline">Ver todos</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {FEATURED.map((app) => (
            <Link key={app.id} href={app.route} className="app-tile uw-card hover:border-[var(--uw-accent)]/50 uw-card-elevated rounded-2xl p-4 flex flex-col items-center justify-center gap-3 text-center group">
              <div className="w-11 h-11 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center transition-transform group-hover:scale-105">
                <img src={app.icon} alt="" className="w-6 h-6" />
              </div>
              <span className="text-sm font-semibold text-[var(--uw-brand-text)]">{app.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="uw-card rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-[var(--uw-border)]">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-[var(--uw-brand-text)]">Módulos principais</h3>
              <p className="text-xs text-[var(--uw-muted)] mt-0.5">Acesso rápido às áreas do workspace</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {modules.map((m) => (
              <Link key={m.href} href={m.href} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--uw-surface-2)] hover:bg-[var(--uw-surface-3)] transition">
                <div className="w-9 h-9 rounded-xl bg-[var(--uw-surface)] border border-[var(--uw-border)] flex items-center justify-center shrink-0">
                  <img src={m.icon} alt="" className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--uw-brand-text)]">{m.name}</p>
                  <p className="text-[11px] text-[var(--uw-muted)] truncate">{m.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="uw-card rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-[var(--uw-border)]">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-[var(--uw-brand-text)]">Serviços do Workspace</h3>
              <p className="text-xs text-[var(--uw-muted)] mt-0.5">Disponibilidade dos módulos incluídos no seu plano</p>
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--uw-surface-2)]">
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${online === false ? "bg-amber-400" : "bg-emerald-500"}`}></span>
                <div>
                  <p className="text-xs font-semibold text-[var(--uw-text)]">Workspace Unifique</p>
                  <p className="text-[11px] text-[var(--uw-muted)]">Ambiente corporativo principal</p>
                </div>
              </div>
              <span className={`text-[11px] font-semibold ${online === false ? "text-amber-600" : "text-emerald-600"}`}>{online === false ? "Instável" : "Operacional"}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--uw-surface-2)]">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--uw-cyan)]"></span>
                <div>
                  <p className="text-xs font-semibold text-[var(--uw-text)]">Aplicativos do Workspace</p>
                  <p className="text-[11px] text-[var(--uw-muted)]">Liberados conforme o seu plano</p>
                </div>
              </div>
              <Link href="/apps" className="text-[11px] font-medium text-[var(--uw-accent)] hover:underline">Ver catálogo</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

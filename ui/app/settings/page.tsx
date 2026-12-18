"use client";
import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "ocean";

const THEME_OPTIONS: { id: Theme; label: string; desc: string; swatch: string }[] = [
  { id: "light", label: "Claro", desc: "Fundo claro — padrão do workspace", swatch: "linear-gradient(135deg,#F7F9FC,#e8edf5)" },
  { id: "dark", label: "Escuro", desc: "Fundo escuro — menor cansaço visual", swatch: "linear-gradient(135deg,#0B0F1A,#1e293b)" },
  { id: "ocean", label: "Oceano", desc: "Azul-marinho e ciano", swatch: "linear-gradient(135deg,#04121f,#0e3a56)" },
];

export default function SettingsPage() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    try {
      const s = localStorage.getItem("uw-theme") as Theme | null;
      if (s && ["light", "dark", "ocean"].includes(s)) setTheme(s);
    } catch { /* ignore */ }
  }, []);

  function applyTheme(t: Theme) {
    setTheme(t);
    try { localStorage.setItem("uw-theme", t); } catch { /* ignore */ }
    document.documentElement.setAttribute("data-theme", t);
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="uw-card rounded-2xl p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
          <svg className="w-6 h-6 text-[var(--uw-brand-text)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">Configurações</h1>
          <p className="text-xs text-[var(--uw-muted)] mt-0.5">Preferências da sua conta e do workspace</p>
        </div>
      </div>

      {/* Aparência */}
      <section className="uw-card rounded-2xl p-6">
        <h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Aparência</h2>
        <p className="text-xs text-[var(--uw-muted)] mt-1">Escolha o tema do Unifique Workspace. A preferência fica salva neste dispositivo.</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => applyTheme(opt.id)}
                className={`text-left rounded-2xl border-2 p-3 transition ${active ? "border-[var(--uw-accent)]" : "border-[var(--uw-border)] hover:border-[var(--uw-accent)]/50"}`}
              >
                <div className="h-16 rounded-xl mb-3 border border-[var(--uw-border)]" style={{ background: opt.swatch }} />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[var(--uw-brand-text)]">{opt.label}</span>
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? "border-[var(--uw-accent)]" : "border-[var(--uw-border)]"}`}>
                    {active && <span className="w-2 h-2 rounded-full bg-[var(--uw-accent)]" />}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--uw-muted)] mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Conta e acesso */}
      <section className="uw-card rounded-2xl p-6">
        <h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Conta e acesso</h2>
        <p className="text-xs text-[var(--uw-muted)] mt-1">O acesso ao workspace é gerenciado pela sua organização Unifique.</p>
        <div className="mt-4 rounded-xl bg-[var(--uw-surface-2)] border border-[var(--uw-border)] p-4 flex items-start gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--uw-muted-2)] mt-1 shrink-0"></span>
          <div>
            <p className="text-xs font-semibold text-[var(--uw-text)]">Entrada única (SSO) da organização</p>
            <p className="text-[11px] text-[var(--uw-muted)] mt-0.5">
              A gestão de usuários, papéis e sessão será ativada junto com o provisionamento da sua organização.
            </p>
          </div>
        </div>
      </section>

      {/* Workspace */}
      <section className="uw-card rounded-2xl p-6">
        <h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Workspace</h2>
        <div className="mt-3 divide-y divide-[var(--uw-border)] text-sm">
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[var(--uw-muted)]">Ambiente</span>
            <span className="text-xs font-medium text-[var(--uw-text)]">Produção</span>
          </div>
          <div className="py-2.5 flex items-center justify-between">
            <span className="text-[var(--uw-muted)]">Idioma</span>
            <span className="text-xs font-medium text-[var(--uw-text)]">Português (Brasil)</span>
          </div>
        </div>
      </section>
    </div>
  );
}

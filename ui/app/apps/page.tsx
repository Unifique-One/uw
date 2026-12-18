"use client";
import Link from "next/link";
import { APPS, CATEGORIES } from "../lib/catalog";

// Catálogo de aplicativos. Todos os apps são gratuitos para contas criadas;
// o acesso é controlado pelo login (AppShell -> LoginGate). Contas
// @redeunifique.com.br não têm limite de uso; as demais, 10 min por sessão.

export default function AppsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--uw-surface)] p-6 rounded-2xl border border-[var(--uw-border)] shadow-[0_2px_10px_var(--uw-shadow-soft)]">
        <div>
          <span className="text-xs font-semibold text-[var(--uw-blue)] uppercase tracking-wider">Catálogo Modular</span>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--uw-brand-text)] mt-1">Todos os Aplicativos do Workspace</h1>
          <p className="text-xs sm:text-sm text-[var(--uw-muted)] mt-1">
            Todos os aplicativos são gratuitos. Faça login com sua conta para acessar.
          </p>
        </div>
        <Link href="/" className="self-start sm:self-center px-4 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-medium hover:bg-[var(--uw-surface-2)] transition">← Voltar ao Início</Link>
      </div>

      {CATEGORIES.map((cat) => (
        <div key={cat} className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--uw-muted)] uppercase tracking-wider px-1">{cat}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {APPS.filter((a) => a.category === cat).map((app) => (
              <Link
                key={app.id}
                href={app.route}
                className="app-tile bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-4 flex items-start gap-4 text-left shadow-[0_2px_10px_var(--uw-shadow-soft)] transition hover:shadow-[0_4px_20px_var(--uw-shadow)] hover:border-[var(--uw-blue)]/50"
              >
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-[#E1F5FE]">
                  <img src={app.icon} alt="" className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[var(--uw-brand-text)] truncate">{app.fullName}</h3>
                  <p className="text-xs text-[var(--uw-muted)] mt-1 line-clamp-2">{app.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
"use client";
import Link from "next/link";

// Tela de acesso exibida quando um visitante sem conta/logado tenta abrir um
// aplicativo. Todo app do Unifique Workspace exige conta criada + login: os
// ícones continuam visíveis no catálogo e no menu lateral, mas o app só abre
// para quem está autenticado. O param "next" preserva o destino pós-login.
export function LoginGate({ appName, next }: { appName: string; next?: string }) {
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="flex items-center justify-center py-8 sm:py-14">
      <div className="uw-card rounded-3xl p-8 sm:p-10 max-w-lg w-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8 text-[var(--uw-accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--uw-brand-text)]">Acesse o {appName}</h1>
        <p className="text-sm text-[var(--uw-muted)] mt-3 leading-relaxed">
          Os aplicativos do Unifique Workspace são exclusivos para contas criadas.
          Faça login para abrir o <strong>{appName}</strong> ou crie uma conta gratuita em segundos.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href={`/login${q}`} className="px-6 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition">
            Entrar
          </Link>
          <Link href={`/signup${q}`} className="px-6 py-3 rounded-xl border border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)] text-[var(--uw-text-2)] font-semibold text-sm transition">
            Criar conta gratuita
          </Link>
        </div>
        <p className="mt-4 text-[11px] text-[var(--uw-muted-2)]">
          Já tem conta?{" "}
          <Link href={`/login${q}`} className="text-[var(--uw-accent)] font-medium hover:underline">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
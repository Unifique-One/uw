"use client";
import Link from "next/link";
import { useAuth } from "../lib/auth";

// Tela de upgrade exibida quando um usuário sem plano pago tenta acessar um
// app que exige plano. Reforça o modelo freemium: no gratuito usa-se Notes,
// Meet (10 min), Calendar e Docs; o demais e limites acima só com plano.
export function UpgradeGate({ appName }: { appName: string }) {
  const { user } = useAuth();
  return (
    <div className="flex items-center justify-center py-8 sm:py-14">
      <div className="uw-card rounded-3xl p-8 sm:p-10 max-w-lg w-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8 text-[var(--uw-accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--uw-brand-text)]">{appName} exige um plano pago</h1>
        <p className="text-sm text-[var(--uw-muted)] mt-3 leading-relaxed">
          No plano gratuito você usa o <strong>UW Notes</strong>, o <strong>UW Meet</strong> (vídeo de 10 min),
          o <strong>UW Calendar</strong> e o <strong>UW Docs</strong>. Para acessar todos os aplicativos e
          usar acima dos limites, escolha um plano do Unifique Workspace.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/planos" className="px-6 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition">
            Conhecer os planos
          </Link>
          {!user && (
            <Link href="/signup" className="px-6 py-3 rounded-xl border border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)] text-[var(--uw-text-2)] font-semibold text-sm transition">
              Criar conta
            </Link>
          )}
        </div>
        {!user && (
          <p className="mt-4 text-[11px] text-[var(--uw-muted-2)]">
            Já tem conta?{" "}
            <Link href="/login" className="text-[var(--uw-accent)] font-medium hover:underline">Entrar</Link>
          </p>
        )}
      </div>
    </div>
  );
}

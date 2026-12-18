"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { login } from "../lib/auth";

const inputCls =
  "w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none transition focus:border-[var(--uw-accent)] focus:ring-2 focus:ring-[var(--uw-accent)]/20";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  // Destino pós-login (?next= ou ?redirect=). Somente caminhos internos
  // (começam com "/" e não "//") para evitar open redirect.
  const rawRedirect = params.get("next") || params.get("redirect") || "/";
  const redirect = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Informe e-mail e senha.");
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      router.push(redirect);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="uw-card rounded-3xl shadow-2xl w-full max-w-md overflow-hidden p-6 sm:p-8">
      <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">Entrar no workspace</h1>
      <p className="text-sm text-[var(--uw-muted)] mt-1">Acesse sua conta Unifique Workspace.</p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[var(--uw-text-2)] mb-1.5" htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@suaempresa.com.br"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--uw-text-2)] mb-1.5" htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputCls}
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-500">{error}</div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full px-5 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white font-semibold text-sm transition shadow-sm flex items-center justify-center gap-2"
        >
          {submitting && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
          {submitting ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <p className="mt-5 text-center text-[11px] text-[var(--uw-muted)]">
        Não tem conta?{" "}
        <Link href="/signup" className="text-[var(--uw-accent)] font-medium hover:underline">Criar conta</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[var(--uw-brand)]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[32rem] h-[32rem] rounded-full bg-[var(--uw-blue)]/25 blur-3xl" />
        <div className="absolute top-1/3 -left-40 w-[28rem] h-[28rem] rounded-full bg-[var(--uw-cyan)]/20 blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[26rem] h-[26rem] rounded-full bg-[var(--uw-yellow)]/10 blur-3xl" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 sm:p-6">
        <Link href="/" className="flex items-center gap-3 mb-6 group">
          <img src="/icons/unifique-workspace.svg" alt="Unifique Workspace" className="w-11 h-11 rounded-2xl ring-1 ring-white/20 shadow-lg" />
          <div className="text-left">
            <p className="text-white font-bold text-lg leading-tight tracking-tight">Unifique Workspace</p>
          </div>
        </Link>

        <Suspense fallback={<div className="uw-card rounded-3xl w-full max-w-md h-80 animate-pulse" />}>
          <LoginForm />
        </Suspense>

        <p className="mt-5 text-[11px] text-white/60">
          Ao entrar, você concorda com os Termos de Serviço e a Política de Privacidade.
        </p>
      </div>
    </div>
  );
}

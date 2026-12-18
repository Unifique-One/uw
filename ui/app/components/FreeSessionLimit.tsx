"use client";
import { useEffect, useState } from "react";
import { useAuth, hasFullAccessDomain } from "../lib/auth";

// Limite de uso do plano gratuito: contas fora de @redeunifique.com.br têm
// 10 minutos de uso por sessão. Contas @redeunifique.com.br não têm limite
// (este componente não renderiza nada para elas). O início da sessão fica em
// sessionStorage (por aba); ao zerar, um overlay informa o limite.

const LIMIT_SEC = 600; // 10 minutos
const SS_KEY = "uw_free_session_start";

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function FreeSessionLimit() {
  const { user, loading } = useAuth();
  const limited = !!user && !loading && !hasFullAccessDomain(user.email);
  const [remaining, setRemaining] = useState(LIMIT_SEC);

  useEffect(() => {
    if (!limited) return;
    let start = 0;
    try {
      const raw = sessionStorage.getItem(SS_KEY);
      start = raw ? Number(raw) : 0;
      if (!start || Number.isNaN(start)) {
        start = Date.now();
        sessionStorage.setItem(SS_KEY, String(start));
      }
    } catch {
      start = Date.now();
    }
    const tick = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      setRemaining(Math.max(0, LIMIT_SEC - elapsed));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [limited]);

  if (!limited) return null;
  const reached = remaining <= 0;

  return (
    <>
      {!reached && (
        <div className="fixed bottom-3 right-3 z-40 px-3 py-1.5 rounded-full bg-[var(--uw-surface)] border border-[var(--uw-border)] shadow-md text-[11px] font-medium text-[var(--uw-muted)] select-none">
          Tempo gratuito: <span className="font-mono text-[var(--uw-brand-text)]">{fmt(remaining)}</span>
        </div>
      )}

      {reached && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4">
          <div className="uw-card rounded-3xl p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            </div>
            <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Limite gratuito atingido</h2>
            <p className="text-sm text-[var(--uw-muted)] mt-2 leading-relaxed">
              O tempo de uso gratuito desta sessão (10 minutos) acabou. Contas do domínio{" "}
              <strong>@redeunifique.com.br</strong> não têm limite de uso.
            </p>
            <button
              onClick={() => {
                try { sessionStorage.removeItem(SS_KEY); sessionStorage.setItem(SS_KEY, String(Date.now())); } catch { /* ignore */ }
                setRemaining(LIMIT_SEC);
              }}
              className="mt-6 px-6 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition"
            >
              Iniciar nova sessão
            </button>
          </div>
        </div>
      )}
    </>
  );
}
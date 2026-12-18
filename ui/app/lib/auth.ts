"use client";
import { useCallback, useEffect, useState } from "react";

// Autenticação do Unifique Workspace. A sessão vive em cookie httpOnly
// (o backend fala com o IAM interno; o cliente nunca vê credenciais de
// infraestrutura). Estas funções apenas conversam com o backend.

export type UWUser = { email: string; name: string; plan?: string };

type MeResponse = { authenticated: boolean; user?: UWUser };

// Planos pagos desbloqueiam o workspace completo. "gratuito" (ou ausente)
// dá acesso apenas aos apps free (Notes, Meet com limite de 10 min, Calendar, Docs).
export const PAID_PLANS = ["essencial", "profissional", "premium", "empresarial"];

export function isPaidPlan(plan?: string): boolean {
  return !!plan && PAID_PLANS.includes(plan);
}

// Domínio institucional com acesso total liberado (contas Unifique/parceiras).
// Contas @redeunifique.com.br têm todos os apps desbloqueados, independentemente
// do plano. As demais contas seguem o freemium (apps grátis + plano pago).
export const FULL_ACCESS_DOMAIN = "redeunifique.com.br";
export function hasFullAccessDomain(email?: string): boolean {
  return !!email && email.trim().toLowerCase().endsWith("@" + FULL_ACCESS_DOMAIN);
}

export async function getMe(): Promise<MeResponse> {
  try {
    const r = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (!r.ok) return { authenticated: false };
    return (await r.json()) as MeResponse;
  } catch {
    return { authenticated: false };
  }
}

export async function login(email: string, password: string): Promise<UWUser | null> {
  const r = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ email, password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || "Não foi possível entrar. Tente novamente.");
  return ((data as { user?: UWUser }).user) ?? null;
}

export async function logout(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
  } catch {
    /* ignora */
  }
}

// useAuth lê a sessão atual no backend (cookie httpOnly). Não guarda token
// no cliente; apenas reflete o estado autenticado.
export function useAuth() {
  const [user, setUser] = useState<UWUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const me = await getMe();
    setUser(me.authenticated ? me.user ?? null : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { user, loading, refresh, isPaid: isPaidPlan(user?.plan) };
}

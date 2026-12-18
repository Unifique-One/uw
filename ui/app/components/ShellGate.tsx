"use client";
import { usePathname } from "next/navigation";
import { AppShell } from "./AppShell";

// Rotas de fluxo público (pré-acesso) que renderizam em tela cheia, sem o AppShell.
const PUBLIC_ROUTES = ["/signup", "/login", "/planos-publico"];

export function ShellGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  if (isPublic) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}

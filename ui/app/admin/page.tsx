"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function AdminPage() {
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/health")
      .then((r) => { if (alive) setOnline(r.ok); })
      .catch(() => { if (alive) setOnline(false); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div className="uw-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FFF9C4] flex items-center justify-center">
            <img src="/icons/uw-admin.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--uw-brand-text)]">UW Console</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--uw-brand)] text-[var(--uw-cyan)]">Admin</span>
            </div>
            <p className="text-xs text-[var(--uw-muted)] mt-0.5">Gestão da organização e do Unifique Workspace</p>
          </div>
        </div>
        <Link href="/planos" className="self-start sm:self-center px-4 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition">
          Gerenciar plano
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="uw-card rounded-2xl p-4">
          <p className="text-xs text-[var(--uw-muted)]">Status do workspace</p>
          <p className={`text-lg font-bold mt-1 ${online === false ? "text-amber-600" : "text-emerald-600"}`}>
            {online === null ? "Verificando..." : online ? "Operacional" : "Instável"}
          </p>
        </div>
        <div className="uw-card rounded-2xl p-4">
          <p className="text-xs text-[var(--uw-muted)]">Conexão</p>
          <p className="text-lg font-bold text-[var(--uw-brand-text)] mt-1">Criptografada</p>
          <span className="text-[11px] text-[var(--uw-muted)]">Acesso seguro por HTTPS</span>
        </div>
        <div className="uw-card rounded-2xl p-4">
          <p className="text-xs text-[var(--uw-muted)]">Gestão de acesso</p>
          <p className="text-lg font-bold text-[var(--uw-brand-text)] mt-1">Centralizada</p>
          <span className="text-[11px] text-[var(--uw-muted)]">Login único e permissões</span>
        </div>
      </div>

      <div className="uw-card rounded-2xl p-5">
        <div className="pb-3.5 border-b border-[var(--uw-border)]">
          <h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Serviços e aplicativos</h2>
          <p className="text-xs text-[var(--uw-muted)] mt-1">Disponibilidade dos serviços incluídos no plano da organização.</p>
        </div>
        <div className="mt-3 divide-y divide-[var(--uw-border)]">
          <div className="py-3 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-medium text-[var(--uw-text)]">Workspace Unifique</p>
              <p className="text-xs text-[var(--uw-muted)]">Ambiente corporativo principal</p>
            </div>
            <span className={`text-xs font-semibold ${online === false ? "text-amber-600" : "text-emerald-600"}`}>{online === false ? "Instável" : "Operacional"}</span>
          </div>
          {[
            ["Acesso e segurança", "Login único e permissões da organização"],
            ["Mail · Calendar · Contacts", "Correio, agenda e diretório corporativo"],
            ["Chat", "Mensagens e canais de equipe"],
            ["Meet · Voice", "Reuniões e telefonia"],
            ["Drive", "Arquivos e compartilhamento"],
            ["UW AI", "Assistente de IA (planos Premium e Empresarial)"],
          ].map(([name, desc]) => (
            <div key={name} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-medium text-[var(--uw-text)]">{name}</p>
                <p className="text-xs text-[var(--uw-muted)]">{desc}</p>
              </div>
              <span className="text-xs font-medium text-[var(--uw-accent)]">Em ativação</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

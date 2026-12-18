import Link from "next/link";

export default function Page() {
  return (
    <div className="space-y-5">
      <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-6 shadow-[0_2px_10px_var(--uw-shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
            <img src="/icons/uw-tasks.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Tasks</h1>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-[var(--uw-surface-3)] text-[var(--uw-muted)]">/tasks</span>
            </div>
            <p className="text-xs text-[var(--uw-muted)] mt-0.5">Serviço do workspace</p>
          </div>
        </div>
        <Link href="/apps" className="self-start sm:self-center px-4 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-medium hover:bg-[var(--uw-surface-2)] transition">Todos os apps</Link>
      </div>

      <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-8 shadow-[0_2px_10px_var(--uw-shadow-soft)]">
        <div className="max-w-lg">
          <div className="w-10 h-10 rounded-xl bg-[#E1F5FE] flex items-center justify-center mb-4">
            <img src="/icons/uw-tasks.svg" alt="" className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[var(--uw-brand-text)]">Tarefas</h2>
          <p className="text-sm text-[var(--uw-muted)] mt-2 leading-relaxed">Nenhuma lista de tarefas disponível ainda. Quando o serviço de tarefas estiver integrado, suas atividades aparecerão aqui.</p>
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--uw-surface-2)] border border-[var(--uw-border)] text-xs text-[var(--uw-text-2)]">
            <span className="w-2 h-2 rounded-full bg-slate-300"></span>
            Integração com Serviço do workspace pendente
          </div>
        </div>
      </div>
    </div>
  );
}

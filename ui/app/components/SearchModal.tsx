"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { APPS } from "../lib/catalog";

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return APPS;
    return APPS.filter(
      (a) =>
        a.name.toLowerCase().includes(s) ||
        a.fullName.toLowerCase().includes(s) ||
        a.desc.toLowerCase().includes(s) ||
        a.category.toLowerCase().includes(s) ||
        a.route.toLowerCase().includes(s)
    );
  }, [q]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { onClose(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); const r = results[active]; if (r) { onClose(); router.push(r.route); } }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, active, onClose, router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-20 sm:pt-28 px-4 bg-slate-950/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl uw-card rounded-2xl shadow-2xl overflow-hidden fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--uw-border)]">
          <svg className="w-5 h-5 text-[var(--uw-accent)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            placeholder="Buscar aplicativos, seções ou comandos..."
            className="flex-1 bg-transparent text-sm sm:text-base outline-none text-[var(--uw-text)] placeholder-[var(--uw-muted-2)]"
            autoComplete="off"
          />
          <button onClick={onClose} className="text-[11px] px-2 py-1 rounded-md bg-[var(--uw-surface-3)] text-[var(--uw-muted)] hover:text-[var(--uw-text)] transition">ESC</button>
        </div>

        <div className="max-h-[22rem] overflow-y-auto p-2">
          <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--uw-muted-2)]">
            {q.trim() ? `${results.length} resultado(s)` : "Aplicativos do Workspace"}
          </p>
          {results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-[var(--uw-muted)]">Nenhum aplicativo encontrado para “{q}”.</p>
          )}
          <div className="space-y-0.5">
            {results.map((app, i) => (
              <button
                key={app.id}
                onMouseEnter={() => setActive(i)}
                onClick={() => { onClose(); router.push(app.route); }}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition ${i === active ? "bg-[var(--uw-surface-3)]" : "hover:bg-[var(--uw-surface-2)]"}`}
              >
                <div className="w-9 h-9 rounded-xl bg-[var(--uw-surface-2)] border border-[var(--uw-border)] flex items-center justify-center shrink-0">
                  <img src={app.icon} alt="" className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--uw-brand-text)] truncate">{app.fullName}</p>
                  <p className="text-[11px] text-[var(--uw-muted)] truncate">{app.desc}</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--uw-surface-2)] text-[var(--uw-muted-2)] shrink-0">{app.route}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[var(--uw-surface-2)] border-t border-[var(--uw-border)] flex items-center justify-between text-[11px] text-[var(--uw-muted-2)]">
          <span>Unifique Workspace • Busca global</span>
          <div className="flex items-center gap-3">
            <span>Navegar <kbd className="px-1.5 py-0.5 bg-[var(--uw-surface)] rounded border border-[var(--uw-border)]">↑↓</kbd></span>
            <span>Abrir <kbd className="px-1.5 py-0.5 bg-[var(--uw-surface)] rounded border border-[var(--uw-border)]">Enter</kbd></span>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

type Ev = { id: string; title: string; description: string; startsAt: string; endsAt: string; allDay: boolean };

const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function toRFC3339(local: string): string {
  // local: "YYYY-MM-DDTHH:mm" (datetime-local)
  const d = new Date(local);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

export default function CalendarPage() {
  // Suspense adia o prerender (Next 16 cacheComponents): o new Date() abaixo
  // passa a ser computado por visita (cliente), não no build estático.
  return (
    <Suspense fallback={<div className="uw-card rounded-2xl p-8 text-center text-sm text-[var(--uw-muted)]">Carregando agenda...</div>}>
      <CalendarView />
    </Suspense>
  );
}

function CalendarView() {
  const [cursor, setCursor] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [events, setEvents] = useState<Ev[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // modal
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fStart, setFStart] = useState("");
  const [fEnd, setFEnd] = useState("");
  const [saving, setSaving] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const from = ymd(new Date(year, month, 1));
    const to = ymd(new Date(year, month + 1, 0));
    try {
      const r = await fetch(`/api/calendar/events?from=${from}&to=${to}`, { credentials: "same-origin" });
      if (r.status === 401) {
        setError("Faça login para usar o UW Calendar.");
        setEvents([]);
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      setEvents(data.events || []);
    } catch {
      setError("Não foi possível carregar seus eventos.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    void load();
  }, [load]);

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startWd = first.getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const out: (number | null)[] = [];
    for (let i = 0; i < startWd; i++) out.push(null);
    for (let d = 1; d <= days; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [year, month]);

  const byDay = useMemo(() => {
    const m = new Map<number, Ev[]>();
    for (const e of events) {
      const d = new Date(e.startsAt);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        m.set(day, [...(m.get(day) || []), e]);
      }
    }
    return m;
  }, [events, year, month]);

  function openAdd(day: number) {
    const d = new Date(year, month, day, 9, 0, 0);
    const e = new Date(year, month, day, 10, 0, 0);
    setEditingId(null);
    setFTitle("");
    setFDesc("");
    setFStart(toLocalInput(d));
    setFEnd(toLocalInput(e));
    setOpen(true);
  }
  function openEdit(e: Ev) {
    setEditingId(e.id);
    setFTitle(e.title);
    setFDesc(e.description || "");
    setFStart(toLocalInput(new Date(e.startsAt)));
    setFEnd(toLocalInput(new Date(e.endsAt)));
    setOpen(true);
  }
  function toLocalInput(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function saveEvent() {
    if (!fTitle.trim() || !fStart) {
      setError("Informe título e início do evento.");
      return;
    }
    setSaving(true);
    setError("");
    const body = {
      title: fTitle.trim(),
      description: fDesc.trim(),
      startsAt: toRFC3339(fStart),
      endsAt: toRFC3339(fEnd) || toRFC3339(fStart),
      allDay: false,
    };
    try {
      const url = editingId ? "/api/calendar/events/" + editingId : "/api/calendar/events";
      const method = editingId ? "PUT" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error(String(r.status));
      setOpen(false);
      await load();
    } catch {
      setError("Não foi possível salvar o evento.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent() {
    if (!editingId) return;
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/calendar/events/" + editingId, { method: "DELETE", credentials: "same-origin" });
      if (!r.ok) throw new Error(String(r.status));
      setOpen(false);
      await load();
    } catch {
      setError("Não foi possível excluir o evento.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]";

  return (
    <div className="space-y-5">
      <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-6 shadow-[0_2px_10px_var(--uw-shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
            <img src="/icons/uw-calendar.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Calendar</h1>
            <p className="text-xs text-[var(--uw-muted)] mt-0.5">Sua agenda, salva na sua conta.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="px-3 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-semibold hover:bg-[var(--uw-surface-3)] transition">←</button>
          <button onClick={() => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); setCursor(d); }} className="px-3 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-semibold hover:bg-[var(--uw-surface-3)] transition">Hoje</button>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="px-3 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-semibold hover:bg-[var(--uw-surface-3)] transition">→</button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-500">{error}</div>}

      <div className="uw-card rounded-2xl p-4">
        <p className="text-sm font-semibold text-[var(--uw-brand-text)] mb-3">{MONTHS[month]} de {year}{loading && " · carregando..."}</p>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WD.map((w) => <div key={w} className="text-center text-[10px] font-semibold uppercase text-[var(--uw-muted)] py-1">{w}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => (
            <div
              key={i}
              onClick={() => day && openAdd(day)}
              className={`min-h-[100px] lg:min-h-[124px] rounded-xl border p-2 transition ${day ? "border-[var(--uw-border)] bg-[var(--uw-surface-2)] hover:border-[var(--uw-accent)]/50 cursor-pointer" : "border-transparent"}`}
            >
              {day && (
                <>
                  <span className="text-[11px] font-semibold text-[var(--uw-muted)]">{day}</span>
                  <div className="mt-1 space-y-1">
                    {(byDay.get(day) || []).slice(0, 3).map((e) => (
                      <button
                        key={e.id}
                        onClick={(ev) => { ev.stopPropagation(); openEdit(e); }}
                        className="block w-full text-left text-[10px] font-medium px-1.5 py-1 rounded-md bg-[var(--uw-blue)]/15 text-[#06A9EC] truncate hover:bg-[var(--uw-blue)]/25 transition"
                        title={e.title}
                      >
                        {new Date(e.startsAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} {e.title}
                      </button>
                    ))}
                    {(byDay.get(day) || []).length > 3 && (
                      <span className="block text-[9px] text-[var(--uw-muted)]">+{(byDay.get(day) || []).length - 3}</span>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal adicionar/editar */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)}>
          <div className="uw-card rounded-2xl p-6 max-w-md w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-bold text-[var(--uw-brand-text)]">{editingId ? "Editar evento" : "Novo evento"}</h2>
            <input className={inputCls} value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="Título" />
            <input className={inputCls} value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="Descrição (opcional)" />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-[var(--uw-muted)] mb-1">Início</label>
                <input type="datetime-local" className={inputCls} value={fStart} onChange={(e) => setFStart(e.target.value)} />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[var(--uw-muted)] mb-1">Fim</label>
                <input type="datetime-local" className={inputCls} value={fEnd} onChange={(e) => setFEnd(e.target.value)} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              {editingId ? (
                <button onClick={deleteEvent} disabled={saving} className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 transition">Excluir</button>
              ) : <span />}
              <div className="flex gap-2">
                <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--uw-border)] text-xs font-semibold hover:bg-[var(--uw-surface-3)] transition">Cancelar</button>
                <button onClick={saveEvent} disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white text-xs font-semibold transition">{saving ? "Salvando..." : "Salvar"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

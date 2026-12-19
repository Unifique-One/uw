"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RichTextEditor } from "../components/RichTextEditor";
import { RichTextViewer } from "../components/RichTextViewer";
import { contentFormatFor } from "../components/richTextContent";

type Note = { id: string; title: string; content: string; contentFormat?: string; updatedAt: string };
type NoteVersion = { id: string; title: string; content: string; contentFormat?: string; createdAt: string };

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const revision = useRef(0);
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notes", { credentials: "same-origin" });
      if (response.status === 401) {
        setError("Faça login para usar o UW Notes.");
        setNotes([]);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      setNotes(data.notes || []);
    } catch {
      setError("Não foi possível carregar suas notas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const selected = notes.find((note) => note.id === selectedId) || null;
  const editing = drafting || isEditing;

  const save = useCallback(async (finish = false): Promise<boolean> => {
    if ((!selectedId && !drafting) || savingRef.current) return false;
    if (!title.trim() && !content.trim()) {
      setError("Adicione um título ou conteúdo antes de salvar.");
      return false;
    }
    savingRef.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    const revisionAtStart = revision.current;
    const currentID = selectedId;
    try {
      const response = await fetch(currentID ? `/api/notes/${encodeURIComponent(currentID)}` : "/api/notes", {
        method: currentID ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ title, content, contentFormat: contentFormatFor(content) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const updated = data.note as Note;
      setNotes((previous) => [updated, ...previous.filter((note) => note.id !== updated.id)]);
      const unchanged = revisionAtStart === revision.current;
      if (unchanged) setDirty(false);
      if (!currentID) {
        setSelectedId(updated.id);
        setDrafting(false);
      }
      if (finish && unchanged) {
        revision.current++;
        setSelectedId(null);
        setIsEditing(false);
        setDrafting(false);
        setTitle("");
        setContent("");
        setDirty(false);
        setHistoryOpen(false);
        setNotice("Nota salva na lista lateral. O espaço está pronto para a próxima.");
      } else if (!finish) {
        setNotice("Salvamento automático concluído.");
      } else {
        setNotice("A nota foi salva. As alterações mais recentes continuam no editor.");
      }
      return true;
    } catch {
      setError("Não foi possível salvar a nota. Suas alterações continuam no editor.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [content, drafting, selectedId, title]);

  useEffect(() => {
    if (!dirty || !editing || saving) return;
    const timeout = window.setTimeout(() => { void save(false); }, 1200);
    return () => window.clearTimeout(timeout);
  }, [dirty, editing, saving, save]);

  async function newNote() {
    if (dirty && !(await save(false))) return;
    revision.current++;
    setSelectedId(null);
    setIsEditing(true);
    setTitle("");
    setContent("");
    setDirty(false);
    setDrafting(true);
    setHistoryOpen(false);
    setNotice("");
    setError("");
  }

  async function selectNote(note: Note) {
    if (dirty && !(await save(false))) return;
    revision.current++;
    setSelectedId(note.id);
    setDrafting(false);
    setIsEditing(false);
    setTitle(note.title);
    setContent(note.content);
    setDirty(false);
    setHistoryOpen(false);
    setError("");
    setNotice("");
  }

  async function remove() {
    if (!selectedId || !window.confirm("Excluir esta nota? Esta ação não pode ser desfeita.")) return;
    setError("");
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(selectedId)}`, { method: "DELETE", credentials: "same-origin" });
      if (!response.ok) throw new Error(String(response.status));
      setNotes((previous) => previous.filter((note) => note.id !== selectedId));
      revision.current++;
      setSelectedId(null);
      setIsEditing(false);
      setTitle("");
      setContent("");
      setDirty(false);
      setHistoryOpen(false);
      setNotice("Nota excluída.");
    } catch {
      setError("Não foi possível excluir a nota.");
    }
  }

  async function openHistory() {
    if (!selectedId) return;
    if (dirty && !(await save(false))) return;
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(selectedId)}/versions`, { credentials: "same-origin" });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      setVersions(data.versions || []);
    } catch {
      setError("Não foi possível carregar o histórico desta nota.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function restoreVersion(versionID: string) {
    if (!selectedId || !window.confirm("Restaurar esta versão? O conteúdo atual será preservado no histórico.")) return;
    if (dirty && !(await save(false))) return;
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(selectedId)}/versions/${encodeURIComponent(versionID)}/restore`, {
        method: "POST", credentials: "same-origin",
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const restored = data.note as Note;
      setNotes((previous) => previous.map((note) => note.id === restored.id ? restored : note));
      revision.current++;
      setTitle(restored.title);
      setContent(restored.content);
      setDirty(false);
      setNotice("Versão restaurada. A versão anterior foi mantida no histórico.");
      setHistoryOpen(false);
    } catch {
      setError("Não foi possível restaurar esta versão.");
    }
  }

  const inputClass = "w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-3 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]";

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 rounded-2xl border border-[var(--uw-border)] bg-[var(--uw-surface)] p-5 shadow-[0_2px_10px_var(--uw-shadow-soft)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--uw-surface-3)]"><img src="/icons/uw-notes.svg" alt="" className="h-6 w-6" /></div>
          <div><h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Notes</h1><p className="mt-1 text-xs text-[var(--uw-muted)]">Notas pessoais com formatação rica, sincronizadas na sua conta.</p></div>
        </div>
        <button onClick={() => void newNote()} className="self-start rounded-xl bg-[var(--uw-brand)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 sm:self-center">+ Nova nota</button>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="uw-card overflow-hidden rounded-2xl xl:sticky xl:top-4">
          <div className="flex items-center justify-between border-b border-[var(--uw-border)] px-4 py-4"><div><h2 className="text-sm font-bold text-[var(--uw-brand-text)]">Minhas notas</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">{notes.length} nota{notes.length === 1 ? "" : "s"}</p></div><button onClick={() => void load()} disabled={loading} className="rounded-lg border border-[var(--uw-border)] px-3 py-2 text-xs font-medium text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)] disabled:opacity-50">{loading ? "…" : "Atualizar"}</button></div>
          <div className="max-h-[68vh] overflow-y-auto p-2">
            {loading ? <p className="p-3 text-sm text-[var(--uw-muted)]">Carregando suas notas…</p> : notes.length === 0 ? <div className="p-5 text-center"><p className="text-sm font-semibold text-[var(--uw-brand-text)]">Sua lista está vazia</p><p className="mt-1 text-xs text-[var(--uw-muted)]">Crie uma nota e ela aparecerá aqui após ser salva.</p></div> : (
              <ul className="space-y-1">{notes.map((note) => <li key={note.id}><button onClick={() => void selectNote(note)} className={`w-full rounded-xl border px-3 py-3 text-left transition ${selectedId === note.id ? "border-[var(--uw-accent)] bg-[var(--uw-brand-soft)]" : "border-transparent hover:border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)]"}`}><span className="block truncate text-sm font-semibold text-[var(--uw-brand-text)]">{note.title.trim() || "Sem título"}</span><time className="mt-2 block text-[10px] text-[var(--uw-muted-2)]">{new Date(note.updatedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</time></button></li>)}</ul>
            )}
          </div>
        </aside>

        <section className="uw-card min-w-0 rounded-2xl p-4 sm:p-6">
          {editing ? <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-[var(--uw-brand-text)]">{selected ? "Editar nota" : "Nova nota"}</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">{saving ? "Salvando…" : dirty ? "Alterações pendentes de sincronização" : selected ? "Salvo na sua conta" : "O rascunho só entra na lista depois de salvo"}</p></div>{selected && <button onClick={() => void openHistory()} className="rounded-xl border border-[var(--uw-border)] px-3 py-2 text-xs font-semibold text-[var(--uw-brand-text)] hover:bg-[var(--uw-surface-3)]">Histórico de versões</button>}</div>
            <input className={`${inputClass} text-base font-semibold`} value={title} onChange={(event) => { revision.current++; setTitle(event.target.value); setDirty(true); }} placeholder="Título da nota" aria-label="Título da nota" />
            <RichTextEditor key={selectedId || "new-draft"} content={content} onChange={(value) => { revision.current++; setContent(value); setDirty(true); }} placeholder="Escreva ou importe uma nota..." minHeight="min-h-[52vh]" storageFormat="json" notesTools />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--uw-border)] pt-4"><div className="flex items-center gap-2">{selected && <button onClick={() => void remove()} disabled={saving} className="rounded-xl border border-rose-500/30 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 disabled:opacity-50">Excluir</button>}<span className="text-xs text-[var(--uw-muted)]" aria-live="polite">{saving ? "Salvando…" : dirty ? "Salvamento automático em andamento" : "Tudo salvo"}</span></div><button onClick={() => void save(true)} disabled={saving || (!title.trim() && !content.trim())} className="rounded-xl bg-[var(--uw-brand)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Salvando…" : "Salvar e criar próxima"}</button></div>
          </div> : selected ? <div className="space-y-5"><header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--uw-border)] pb-4"><div><h2 className="text-2xl font-bold text-[var(--uw-brand-text)]">{selected.title || "Sem título"}</h2><p className="mt-2 text-xs text-[var(--uw-muted)]">Atualizada {new Date(selected.updatedAt).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })}</p></div><div className="flex flex-wrap gap-2"><button onClick={() => { setIsEditing(true); setTitle(selected.title); setContent(selected.content); setNotice(""); }} className="rounded-xl bg-[var(--uw-brand)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90">Editar nota</button><button onClick={() => void openHistory()} className="rounded-xl border border-[var(--uw-border)] px-4 py-2.5 text-xs font-semibold text-[var(--uw-brand-text)] hover:bg-[var(--uw-surface-3)]">Histórico</button><button onClick={() => void remove()} className="rounded-xl border border-rose-500/30 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10">Excluir</button></div></header><RichTextViewer content={selected.content} className="min-h-52 px-1 py-2" /></div> : <div className="flex min-h-[45vh] flex-col items-center justify-center px-6 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--uw-brand-soft)]"><img src="/icons/uw-notes.svg" alt="" className="h-7 w-7" /></div><h2 className="mt-4 text-lg font-bold text-[var(--uw-brand-text)]">Suas ideias, bem organizadas</h2><p className="mt-2 max-w-md text-sm leading-6 text-[var(--uw-muted)]">Crie uma nota com títulos, listas, tabelas e código. Depois de salvar, ela fica na lateral e o editor fica pronto para a próxima.</p><button onClick={() => void newNote()} className="mt-5 rounded-xl bg-[var(--uw-brand)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">+ Criar nota</button></div>}
        </section>
      </div>

      {historyOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="notes-history-title" className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--uw-border)] bg-[var(--uw-surface)] shadow-2xl"><header className="flex items-center justify-between border-b border-[var(--uw-border)] p-5"><div><h2 id="notes-history-title" className="font-bold text-[var(--uw-brand-text)]">Histórico de versões</h2><p className="mt-1 text-xs text-[var(--uw-muted)]">As versões anteriores continuam preservadas ao restaurar.</p></div><button onClick={() => setHistoryOpen(false)} className="rounded-lg px-3 py-2 text-sm text-[var(--uw-muted)] hover:bg-[var(--uw-surface-3)]" aria-label="Fechar histórico">✕</button></header><div className="max-h-[65vh] overflow-y-auto p-4">{historyLoading ? <p className="p-4 text-sm text-[var(--uw-muted)]">Carregando histórico…</p> : versions.length === 0 ? <p className="p-4 text-sm text-[var(--uw-muted)]">Ainda não há versões anteriores. Elas serão criadas automaticamente quando a nota for alterada.</p> : <ul className="space-y-3">{versions.map((version) => <li key={version.id} className="rounded-xl border border-[var(--uw-border)] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-[var(--uw-text)]">{version.title || "Sem título"}</p><time className="mt-1 block text-xs text-[var(--uw-muted)]">{new Date(version.createdAt).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })}</time></div><button onClick={() => void restoreVersion(version.id)} className="rounded-lg border border-[var(--uw-border)] px-3 py-2 text-xs font-semibold text-[var(--uw-brand-text)] hover:bg-[var(--uw-surface-3)]">Restaurar versão</button></div><div className="mt-3 max-h-24 overflow-hidden text-xs text-[var(--uw-muted)]"><RichTextViewer content={version.content} /></div></li>)}</ul>}</div></section></div>}
    </div>
  );
}

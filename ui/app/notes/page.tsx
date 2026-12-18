"use client";
import { useCallback, useEffect, useState } from "react";
import { RichTextEditor } from "../components/RichTextEditor";

type Note = { id: string; title: string; content: string; updatedAt: string };

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/notes", { credentials: "same-origin" });
      if (r.status === 401) {
        setError("Faça login para usar o UW Notes.");
        setNotes([]);
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      setNotes(data.notes || []);
    } catch {
      setError("Não foi possível carregar suas notas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = notes.find((n) => n.id === selectedId) || null;

  function selectNote(n: Note) {
    setSelectedId(n.id);
    setTitle(n.title);
    setContent(n.content);
    setError("");
  }

  async function newNote() {
    setError("");
    try {
      const r = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ title: "", content: "" }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      const n = data.note as Note;
      setNotes((prev) => [n, ...prev]);
      setSelectedId(n.id);
      setTitle("");
      setContent("");
    } catch {
      setError("Não foi possível criar a nota.");
    }
  }

  async function save() {
    if (!selectedId) return;
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/notes/" + selectedId, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ title, content }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      const updated = data.note as Note;
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch {
      setError("Não foi possível salvar a nota.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!selectedId) return;
    setError("");
    try {
      const r = await fetch("/api/notes/" + selectedId, { method: "DELETE", credentials: "same-origin" });
      if (!r.ok) throw new Error(String(r.status));
      setNotes((prev) => prev.filter((n) => n.id !== selectedId));
      setSelectedId(null);
      setTitle("");
      setContent("");
    } catch {
      setError("Não foi possível excluir a nota.");
    }
  }

  const inputCls =
    "w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]";

  return (
    <div className="space-y-5">
      <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-6 shadow-[0_2px_10px_var(--uw-shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
            <img src="/icons/uw-notes.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Notes</h1>
            <p className="text-xs text-[var(--uw-muted)] mt-0.5">Suas anotações, sincronizadas na sua conta.</p>
          </div>
        </div>
        <button
          onClick={newNote}
          className="self-start sm:self-center px-4 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition"
        >
          + Nova nota
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-500">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        {/* Lista */}
        <div className="uw-card rounded-2xl p-3 lg:max-h-[70vh] lg:overflow-y-auto">
          {loading ? (
            <p className="text-xs text-[var(--uw-muted)] p-3">Carregando...</p>
          ) : notes.length === 0 ? (
            <p className="text-xs text-[var(--uw-muted)] p-3">Nenhuma nota ainda. Crie a primeira.</p>
          ) : (
            <ul className="space-y-1">
              {notes.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => selectNote(n)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition ${selectedId === n.id ? "bg-[var(--uw-brand-soft)]" : "hover:bg-[var(--uw-surface-3)]"}`}
                  >
                    <p className="text-sm font-semibold text-[var(--uw-brand-text)] truncate">{n.title || "(sem título)"}</p>
                    <p className="text-[11px] text-[var(--uw-muted)] truncate mt-0.5">{n.content.replace(/\n/g, " ").slice(0, 60) || "vazia"}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Editor */}
        <div className="uw-card rounded-2xl p-5">
          {selected ? (
            <div className="space-y-3">
              <input className={inputCls + " font-semibold"} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título da nota" />
              <RichTextEditor key={selected.id} content={content} onChange={setContent} placeholder="Escreva sua nota..." />
              <div className="flex items-center justify-between gap-3">
                <button onClick={remove} className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 transition">
                  Excluir
                </button>
                <button
                  onClick={save}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white text-xs font-semibold transition"
                >
                  {saving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[40vh] flex items-center justify-center text-center">
              <div>
                <p className="text-sm text-[var(--uw-muted)]">Selecione uma nota ou crie uma nova.</p>
                <button onClick={newNote} className="mt-3 px-4 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition">
                  + Nova nota
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

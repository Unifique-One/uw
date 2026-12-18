"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";

// UW Chat: mensagens diretas (DM) em tempo real. Persistência no backend
// (postgres) e push via Server-Sent Events (/api/chat/stream). Acesso exige
// login (AppShell -> LoginGate).

type Conv = { other: string; otherName: string; lastMessage: string; lastAt: string };
type Msg = { id: string; senderEmail: string; senderName: string; recipientEmail: string; body: string; createdAt: string };

function initials(s: string): string {
  return (s || "?").trim().charAt(0).toUpperCase() || "?";
}
function hhmm(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function ChatPage() {
  const { user, loading } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const selectedRef = useRef<string | null>(null);
  const userRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { userRef.current = user?.email || null; }, [user]);

  const loadConversations = useCallback(async () => {
    try {
      const r = await fetch("/api/chat/conversations", { credentials: "same-origin" });
      if (r.ok) {
        const d = await r.json();
        setConvs(Array.isArray(d.conversations) ? d.conversations : []);
      }
    } catch { /* ignore */ }
  }, []);

  // Carga inicial: conversas.
  useEffect(() => {
    if (loading || !user) return;
    void loadConversations();
  }, [loading, user, loadConversations]);

  // Stream em tempo real (SSE).
  useEffect(() => {
    if (loading || !user) return;
    let es: EventSource | null = null;
    try {
      es = new EventSource("/api/chat/stream", { withCredentials: true });
    } catch {
      return;
    }
    es.onmessage = (ev) => {
      let m: Msg;
      try { m = JSON.parse(ev.data); } catch { return; }
      const me = userRef.current;
      const other = m.senderEmail === me ? m.recipientEmail : m.senderEmail;
      const otherName = m.senderEmail === me ? "" : m.senderName;
      setConvs((prev) => {
        const idx = prev.findIndex((c) => c.other === other);
        const conv: Conv = {
          other,
          otherName: otherName || (idx >= 0 ? prev[idx].otherName : other),
          lastMessage: m.body,
          lastAt: m.createdAt,
        };
        if (idx >= 0) {
          const next = prev.slice();
          next[idx] = conv;
          return [conv, ...next.filter((_, i) => i !== idx)];
        }
        return [conv, ...prev];
      });
      if (selectedRef.current === other) {
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      }
    };
    return () => es?.close();
  }, [loading, user]);

  // Histórico da conversa selecionada.
  useEffect(() => {
    if (!selected) { setMessages([]); return; }
    let cancelled = false;
    void (async () => {
      try {
        const r = await fetch(`/api/chat/messages?with=${encodeURIComponent(selected)}`, { credentials: "same-origin" });
        if (r.ok && !cancelled) {
          const d = await r.json();
          setMessages(Array.isArray(d.messages) ? d.messages : []);
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [selected]);

  // Rola para a última mensagem.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const upsertConv = useCallback((other: string, m: Msg) => {
    setConvs((prev) => {
      const idx = prev.findIndex((c) => c.other === other);
      const conv: Conv = { other, otherName: idx >= 0 ? prev[idx].otherName : other, lastMessage: m.body, lastAt: m.createdAt };
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = conv;
        return [conv, ...next.filter((_, i) => i !== idx)];
      }
      return [conv, ...prev];
    });
  }, []);

  const send = useCallback(async () => {
    const body = draft.trim();
    if (!selected || !body || sending) return;
    setSending(true);
    setError("");
    try {
      const r = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ to: selected, body }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d && d.error) || "Falha ao enviar a mensagem.");
      const m = d.message as Msg;
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      upsertConv(selected, m);
      setDraft("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao enviar a mensagem.");
    } finally {
      setSending(false);
    }
  }, [draft, selected, sending, upsertConv]);

  const startNew = useCallback(() => {
    const to = newEmail.trim().toLowerCase();
    if (!to || !to.includes("@")) { setError("Informe um e-mail válido."); return; }
    if (user && to === user.email) { setError("Você não pode conversar consigo mesmo."); return; }
    setError("");
    setSelected(to);
    setNewEmail("");
    setShowNew(false);
  }, [newEmail, user]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--uw-border)] border-t-[var(--uw-accent)] animate-spin" />
      </div>
    );
  }

  const selConv = convs.find((c) => c.other === selected);
  const selName = selConv?.otherName || selected || "";

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-5 shadow-[0_2px_10px_var(--uw-shadow-soft)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E1F5FE] flex items-center justify-center shrink-0">
            <img src="/icons/uw-chat.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Chat</h1>
            <p className="text-xs text-[var(--uw-muted)] mt-0.5">Mensagens diretas em tempo real.</p>
          </div>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="px-4 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition">
          + Novo chat
        </button>
      </div>

      {error && <div role="alert" className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-500">{error}</div>}

      {showNew && (
        <div className="bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl p-4 flex flex-col sm:flex-row gap-2">
          <input
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") startNew(); }}
            type="email"
            placeholder="E-mail de quem você quer conversar..."
            className="flex-1 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]"
          />
          <button onClick={startNew} className="px-5 py-2.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-sm font-semibold transition">Conversar</button>
        </div>
      )}

      {/* Conversas + Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-0 bg-[var(--uw-surface)] border border-[var(--uw-border)] rounded-2xl shadow-[0_2px_10px_var(--uw-shadow-soft)] overflow-hidden lg:h-[68vh]">
        {/* Lista de conversas */}
        <div className={`border-b lg:border-b-0 lg:border-r border-[var(--uw-border)] overflow-y-auto ${selected ? "hidden lg:block" : ""}`}>
          <div className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--uw-muted-2)] border-b border-[var(--uw-border)]">Conversas</div>
          {convs.length === 0 ? (
            <p className="px-4 py-6 text-xs text-[var(--uw-muted)]">Nenhuma conversa ainda. Clique em <strong>Novo chat</strong> para começar.</p>
          ) : (
            <ul>
              {convs.map((c) => (
                <li key={c.other}>
                  <button
                    onClick={() => setSelected(c.other)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition border-b border-[var(--uw-border)] ${selected === c.other ? "bg-[var(--uw-brand-soft)]" : "hover:bg-[var(--uw-surface-2)]"}`}
                  >
                    <span className="w-9 h-9 rounded-full bg-[var(--uw-brand)] text-white text-xs font-bold flex items-center justify-center shrink-0">{initials(c.otherName || c.other)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[var(--uw-brand-text)] truncate">{c.otherName || c.other}</span>
                      <span className="block text-[11px] text-[var(--uw-muted)] truncate">{c.lastMessage}</span>
                    </span>
                    <span className="text-[10px] text-[var(--uw-muted-2)] shrink-0">{hhmm(c.lastAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Visualização da conversa */}
        <div className={`flex flex-col min-h-[50vh] lg:min-h-0 ${selected ? "" : "hidden lg:flex"}`}>
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-center p-6">
              <p className="text-sm text-[var(--uw-muted)]">Selecione uma conversa ou inicie um novo chat.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--uw-border)]">
                <button onClick={() => setSelected(null)} className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--uw-surface-3)] text-[var(--uw-muted)]" aria-label="Voltar">←</button>
                <span className="w-8 h-8 rounded-full bg-[var(--uw-brand)] text-white text-xs font-bold flex items-center justify-center">{initials(selName)}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--uw-brand-text)] truncate">{selName}</p>
                  <p className="text-[11px] text-[var(--uw-muted)] truncate">{selected}</p>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 bg-[var(--uw-bg)]">
                {messages.length === 0 && (
                  <p className="text-center text-xs text-[var(--uw-muted-2)] mt-8">Nenhuma mensagem ainda. Diga olá!</p>
                )}
                {messages.map((m) => {
                  const mine = m.senderEmail === user?.email;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-[var(--uw-brand)] text-white rounded-br-md" : "bg-[var(--uw-surface-2)] text-[var(--uw-text)] rounded-bl-md"}`}>
                        {!mine && m.senderName && <div className="text-[10px] font-semibold text-[var(--uw-accent)] mb-0.5">{m.senderName}</div>}
                        <div className="break-words whitespace-pre-wrap">{m.body}</div>
                        <div className={`text-[10px] mt-0.5 ${mine ? "text-white/70" : "text-[var(--uw-muted-2)]"}`}>{hhmm(m.createdAt)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 px-3 py-3 border-t border-[var(--uw-border)]">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
                  placeholder="Escreva uma mensagem..."
                  className="flex-1 min-w-0 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]"
                />
                <button onClick={() => void send()} disabled={sending || !draft.trim()} className="shrink-0 px-4 py-2.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-50 text-white text-sm font-semibold transition">
                  {sending ? "..." : "Enviar"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
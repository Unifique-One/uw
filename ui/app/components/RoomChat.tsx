"use client";
import { useEffect, useRef, useState } from "react";
import { maxLength, type ChatMessage } from "./chatProtocol";

type Props = {
  open: boolean; close: () => void; messages: ChatMessage[];
  send: (text: string, reply?: string) => Promise<boolean>;
};
const clock = new Intl.DateTimeFormat("pt-BR", {hour:"2-digit", minute:"2-digit"});
const label = (m: ChatMessage) => m.self ? "Você" : m.sender;

export function RoomChat({ open, close, messages, send }: Props) {
  const [draft, setDraft] = useState("");
  const [quote, setQuote] = useState<ChatMessage>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState<string>();
  const field = useRef<HTMLTextAreaElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const latest = messages.at(-1)?.id;
  const filter = query.trim().toLocaleLowerCase("pt-BR");
  const visible = filter ? messages.filter(m => (label(m)+" "+m.text).toLocaleLowerCase("pt-BR").includes(filter)) : messages;
  const lookup = new Map(messages.map(m => [m.id,m]));
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement;
    field.current?.focus({preventScroll:true});
    return () => { if (trigger instanceof HTMLElement) trigger.focus({preventScroll:true}); };
  }, [open]);
  useEffect(() => {
    if (open && !paused && !filter && pane.current) pane.current.scrollTop = pane.current.scrollHeight;
  }, [open, latest, paused, filter]);
  async function submit() {
    if (busy || !draft.trim()) return;
    setBusy(true);
    const ok = await send(draft, quote?.id);
    setBusy(false);
    setFailed(!ok);
    if (ok) {
      setDraft(""); setQuote(undefined); setQuery(""); setPaused(false);
    }
    requestAnimationFrame(() => field.current?.focus({preventScroll:true}));
  }
  if (!open) return null;
  return (
    <aside aria-label="Chat da sala" onKeyDown={e => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
    }} className="meet-rail meet-chat">
      <header className="flex items-center justify-between p-5 pb-2">
        <div><h3 className="font-bold">Chat da sala</h3>
          <p className="text-xs mt-1 text-[var(--uw-muted)]">Mensagens para todos</p></div>
        <button className="text-2xl size-10 rounded-full hover:bg-[var(--uw-surface-3)]" aria-label="Fechar chat" onClick={close}>×</button>
      </header>
      <div className="px-4 py-3">
        <input type="search" aria-label="Pesquisar no chat" value={query} onChange={e => {setQuery(e.target.value);setPaused(false);}}
          placeholder="Buscar mensagem ou pessoa" className="w-full px-3 py-2 text-sm border border-[var(--uw-border)] rounded-full bg-[var(--uw-surface-2)]" />
      </div>
      <div ref={pane} role="log" aria-label="Mensagens da sala" aria-live="polite" onScroll={e => {
        if (filter) return;
        const el = e.currentTarget;
        const away = el.scrollHeight - el.scrollTop - el.clientHeight > 48;
        if (away && !paused) setSeen(latest);
        setPaused(away);
      }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-2 space-y-4">
        {!visible.length && <p className="meet-empty">{filter ? "Nenhuma mensagem encontrada." : <><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 16a3 3 0 0 1-3 3H9l-6 3V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3zM7 9h9M7 13h6"/></svg><strong>Comece a conversa</strong><span>Envie uma mensagem para as pessoas desta reunião.</span></>}</p>}
        {visible.map(m => {
          const original = m.reply && lookup.get(m.reply);
          return <article key={m.id} className={m.self ? "ml-auto w-fit max-w-[90%]" : "w-fit max-w-[90%]"}>
            <div className="flex items-center gap-2 text-xs mb-1">
              <strong className="truncate text-[var(--uw-brand-text)]">{label(m)}</strong>
              <time className="text-[var(--uw-text-2)]">{clock.format(m.ts)}</time>
            </div>
            <div className={"px-3 py-2.5 text-sm rounded-2xl " + (m.self ? "bg-[var(--uw-indigo)] text-white rounded-tr-sm" : "bg-[var(--uw-surface-3)] rounded-tl-sm")}>
              {m.reply && <blockquote className="border-l-2 border-[var(--uw-cyan)] pl-2 mb-2 text-xs line-clamp-2 wrap-anywhere">{original ? label(original)+" · "+original.text : "Mensagem anterior indisponível"}</blockquote>}
              <p className="whitespace-pre-wrap wrap-anywhere" dir="auto">{m.text}</p>
            </div>
            <button disabled={busy} className="text-xs py-1 text-[var(--uw-brand-text)] hover:underline" onClick={() => {setQuote(m);field.current?.focus();}}>Responder</button>
          </article>;
        })}
      </div>
      {paused && !filter && <button onClick={() => setPaused(false)} className="self-center my-1 text-xs font-semibold rounded-full py-2 px-4 bg-[var(--uw-yellow)] text-[var(--uw-indigo)]">{seen !== latest ? "Novas mensagens ↓" : "Ir para o fim ↓"}</button>}
      <form onSubmit={e => {e.preventDefault();void submit();}} className="meet-compose space-y-2">
        {quote && <div className="flex gap-2 text-xs border-l-2 border-[var(--uw-blue)] pl-2 items-center">
          <span className="truncate flex-1">Respondendo a {label(quote)} · {quote.text}</span>
          <button type="button" disabled={busy} aria-label="Cancelar resposta" className="text-lg px-2" onClick={() => setQuote(undefined)}>×</button>
        </div>}
        {failed && <p role="alert" className="text-sm">Falha no envio. Confira a conexão e tente novamente.</p>}
        <textarea ref={field} aria-label="Mensagem para a sala" maxLength={maxLength} rows={2} readOnly={busy} value={draft}
          placeholder="Escreva para todos…" onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {if (e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {e.preventDefault();void submit();}}}
          className="w-full rounded-xl border border-[var(--uw-border)] p-3 bg-[var(--uw-surface-2)] text-sm resize-none focus:outline-[var(--uw-blue)]" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--uw-text-2)]">{draft.length}/{maxLength}<br/>Shift + Enter para pular linha</span>
          <button className="uw-action" disabled={busy || !draft.trim()}>{busy ? "Enviando…" : failed ? "Tentar novamente" : "Enviar"}</button>
        </div>
        <p className="text-xs text-[var(--uw-text-2)]">O histórico fica salvo nesta sala para os participantes autorizados.</p>
      </form>
    </aside>
  );
}

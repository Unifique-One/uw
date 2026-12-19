"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMeetRoom } from "./MeetRoomProvider";
import { RoomChat } from "./RoomChat";
import { MeetingGrid } from "./MeetingGrid";
import "./meeting.css";

// View completa da sala do Meet: grid de vídeos, controles, participantes,
// chat da sala, convite (link + e-mails) e limite do plano gratuito.
// Usada em /meet e /meet/<id> quando o usuário está na reunião.

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const ic = { className: "w-5 h-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const IconMic = () => <svg {...ic}><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" /><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4" /></svg>;
const IconMicOff = () => <svg {...ic}><path d="M2 2l20 20" /><path d="M9 9v2a3 3 0 0 0 5 2.1M15 9V5a3 3 0 0 0-5.5-1.7M5 10v1a7 7 0 0 0 12 4.9M19 10v1a7 7 0 0 1-.6 2.8M12 18v4" /></svg>;
const IconCam = () => <svg {...ic}><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3z" /></svg>;
const IconCamOff = () => <svg {...ic}><path d="M2 2l20 20" /><path d="M7.5 7.5H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 1.5-.7M16 10l6-3v10l-4-2M9.5 9.5A2 2 0 0 0 11 13" /></svg>;
const IconScreen = () => <svg {...ic}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M12 7v5M9.5 9.5 12 7l2.5 2.5" /></svg>;
const IconUsers = () => <svg {...ic}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></svg>;
const IconUserPlus = () => <svg {...ic}><path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>;
const IconExpand = () => <svg {...ic}><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3" /></svg>;
const IconPhone = () => <svg {...ic}><path d="M10.7 13.3a11 11 0 0 0 3.5 3.5l1.6-1.6a1.5 1.5 0 0 1 1.6-.3 7 7 0 0 0 2.4.4 1.5 1.5 0 0 1 1.5 1.5V20a1.5 1.5 0 0 1-1.6 1.5A17.5 17.5 0 0 1 2.5 4.6 1.5 1.5 0 0 1 4 3h3.2a1.5 1.5 0 0 1 1.5 1.5 7 7 0 0 0 .4 2.4 1.5 1.5 0 0 1-.4 1.6z" /></svg>;
const IconCopy = () => <svg {...ic}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>;
const IconCheck = () => <svg {...ic}><path d="m5 13 4 4L19 7" /></svg>;
const IconClose = () => <svg {...ic}><path d="M18 6 6 18M6 6l12 12" /></svg>;
const IconChat = () => <svg {...ic}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
type RoomInfo = { id: string; name?: string; permanent?: boolean; ownerEmail: string; isOwner: boolean; canAccess: boolean; invited: string[] };

export function MeetRoomView() {
  const {
    roomName, participants,
    micOn, camOn, screenOn, secondsLeft, limitReached, isFree, isHost, hostIdentity, status,
    chatMessages, sendChat,
    toggleMic, toggleCam, toggleScreen, leave,
  } = useMeetRoom();
  const [showPanel, setShowPanel] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [inviteEmails, setInviteEmails] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [lastRead, setLastRead] = useState<string>();
  const unread = showChat ? 0 : chatMessages.slice(chatMessages.findIndex(m => m.id === lastRead) + 1).filter(m => !m.self).length;
  const closeChat = () => { setLastRead(chatMessages.at(-1)?.id); setShowChat(false); };
  const roomRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => { dialog?.close(); document.body.style.overflow = previous; };
  }, []);
  const total = participants.length;

  const inviteLink = typeof window !== "undefined" ? `${window.location.origin}/meet/${encodeURIComponent(roomName)}` : "";

  // Info da sala (dono/convidados) para o convite por e-mail.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const r = await fetch(`/api/meet/rooms/${encodeURIComponent(roomName)}`, { credentials: "same-origin" });
        if (r.ok && !cancelled) {
          const d = await r.json();
          if (d && d.room) setRoomInfo(d.room as RoomInfo);
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [roomName]);

  function goFullscreen() {
    const el = roomRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void el.requestFullscreen?.();
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch { /* ignore */ }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(roomName);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2200);
    } catch { /* ignore */ }
  }

  const doInvite = useCallback(async () => {
    setInviteMsg("");
    const emails = inviteEmails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
    if (emails.length === 0) { setInviteMsg("Informe ao menos um e-mail."); return; }
    setInviting(true);
    try {
      const r = await fetch(`/api/meet/rooms/${encodeURIComponent(roomName)}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ emails }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d && d.error) || "Falha ao convidar");
      if (d && d.room) setRoomInfo(d.room as RoomInfo);
      setInviteEmails("");
      setInviteMsg("Convidado(s) adicionado(s).");
    } catch (e) {
      setInviteMsg(e instanceof Error ? e.message : "Falha ao convidar");
    } finally {
      setInviting(false);
    }
  }, [inviteEmails, roomName]);

  const isOwner = roomInfo ? roomInfo.isOwner && !roomInfo.permanent : isHost;

  return (
    <dialog ref={dialogRef} className="meet-dialog" aria-label="UW Meet" onCancel={e => {
      e.preventDefault();
      if (showInvite) setShowInvite(false);
      else if (showPanel) setShowPanel(false);
      else if (showChat) closeChat();
    }}>
    <div ref={roomRef} className="meet-room">
      <div className="meet-main">
        <header className="meet-top">
          <span className="meet-wordmark"><IconCam /> UW Meet</span>
          <button className="meet-code" onClick={copyCode} title="Copiar código da sala">
            <span className="truncate">{copiedCode ? "Copiado" : roomInfo?.name || roomName}</span>
            {copiedCode ? <IconCheck/> : <IconCopy/>}
          </button>
          {isFree && !limitReached && <time title="Tempo restante" className="text-[var(--uw-yellow)] tabular-nums">{formatClock(secondsLeft)}</time>}
          <span className="meet-status">{status || "Em reunião"}</span>
          <Link className="meet-min" href="/" aria-label="Minimizar reunião" title="Minimizar reunião">
            <svg {...ic}><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 8l5 5m0-5v5H7"/><rect x="14" y="14" width="4" height="3" rx=".5"/></svg>
          </Link>
        </header>
        <MeetingGrid />
        {total === 1 && <div className="meet-alone">
          <span>Você é a primeira pessoa na sala.</span>
          <button onClick={copyInvite}>{copied ? "Link copiado" : "Copiar link"}</button>
        </div>}
        <div className="meet-tools" role="group" aria-label="Controles da reunião">
          <button onClick={() => void toggleMic()} aria-pressed={micOn} className={!micOn ? "off" : ""} title={micOn ? "Silenciar" : "Ativar mic"} aria-label="Microfone">
            {micOn ? <IconMic /> : <IconMicOff />}
          </button>
          <button onClick={() => void toggleCam()} aria-pressed={camOn} className={!camOn ? "off" : ""} title={camOn ? "Desligar câmera" : "Ligar câmera"} aria-label="Câmera">
            {camOn ? <IconCam /> : <IconCamOff />}
          </button>
          <button onClick={() => void toggleScreen()} aria-pressed={screenOn} className={screenOn ? "selected" : ""} title={screenOn ? "Parar compartilhamento" : "Compartilhar tela"} aria-label="Compartilhar tela">
            <IconScreen />
          </button>
          <button onClick={() => setShowInvite(true)} title="Convidar" aria-label="Convidar">
            <IconUserPlus />
          </button>
          <button onClick={goFullscreen} title="Tela cheia" aria-label="Tela cheia">
            <IconExpand />
          </button>
          <button onClick={() => void leave()} className="meet-end" title="Sair" aria-label="Sair">
            <IconPhone /><span>Sair</span>
          </button>
          <button onClick={() => { setShowPanel((v) => !v); closeChat(); }} aria-expanded={showPanel} className={showPanel ? "selected" : ""} title="Participantes" aria-label="Participantes">
            <IconUsers /><span className="meet-count">{total}</span>
          </button>
          <button onClick={() => { if (showChat) closeChat(); else setShowChat(true); setShowPanel(false); }} aria-expanded={showChat} className={showChat ? "selected" : ""} title="Chat da sala" aria-label="Chat da sala">
            <IconChat />
            {unread > 0 && <span role="status" className="absolute -top-1 -right-1 rounded-full min-w-5 px-1 text-xs leading-5 font-bold bg-[var(--uw-yellow)] text-[var(--uw-indigo)]">{unread > 99 ? "99+" : unread}</span>}
          </button>
        </div>
      </div>

      {/* Painel de participantes */}
      {showPanel && (
        <div className="meet-rail">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--uw-border)]">
            <h3 className="text-sm font-semibold text-[var(--uw-brand-text)]">Participantes ({total})</h3>
            <button onClick={() => setShowPanel(false)} className="p-1.5 rounded-lg hover:bg-[var(--uw-surface-3)] transition" aria-label="Fechar"><IconClose /></button>
          </div>
          <ul className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {participants.map((p) => (
              <li key={p.identity} className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--uw-surface-2)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[var(--uw-surface-3)] text-[var(--uw-brand-text)] text-[11px] font-bold flex items-center justify-center shrink-0">
                    {(p.identity || "?").charAt(0).toUpperCase()}
                  </span>
                  <span className="text-xs font-medium text-[var(--uw-text)] truncate">{p.identity}{p.isLocal ? " (você)" : ""}</span>
                </div>
                {hostIdentity === p.identity && <span className="text-[9px] font-semibold uppercase tracking-wide text-[var(--uw-accent)] shrink-0">Anfitrião</span>}
              </li>
            ))}
          </ul>
          <div className="p-3 border-t border-[var(--uw-border)]">
            <button onClick={() => { setShowPanel(false); setShowInvite(true); }} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition">
              <IconUserPlus /> Convidar pessoas
            </button>
          </div>
        </div>
      )}

      <RoomChat key={roomName} open={showChat} close={closeChat} messages={chatMessages} send={sendChat} />

      {/* Modal de convite */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowInvite(false)}>
          <div className="uw-card rounded-2xl p-6 max-w-md w-full space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--uw-brand-text)]">Convidar para a reunião</h2>
              <button onClick={() => setShowInvite(false)} className="p-1.5 rounded-lg hover:bg-[var(--uw-surface-3)] transition" aria-label="Fechar"><IconClose /></button>
            </div>

            {/* Convite por e-mail (só o dono) */}
            {isOwner && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--uw-muted-2)] mb-1.5">Convidar por e-mail</p>
                <div className="flex items-start gap-2">
                  <textarea
                    value={inviteEmails}
                    onChange={(e) => setInviteEmails(e.target.value)}
                    rows={2}
                    placeholder="email@empresa.com.br, outro@empresa.com.br"
                    className="flex-1 min-w-0 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2 text-xs text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)] resize-y"
                  />
                  <button onClick={() => void doInvite()} disabled={inviting} className="shrink-0 px-4 py-2 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white text-xs font-semibold transition">
                    {inviting ? "..." : "Convidar"}
                  </button>
                </div>
                {inviteMsg && <p className="text-[11px] text-[var(--uw-muted)] mt-1.5">{inviteMsg}</p>}
                {roomInfo && roomInfo.invited.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {roomInfo.invited.map((e) => (
                      <span key={e} className="text-[10px] px-2 py-1 rounded-full bg-[var(--uw-surface-2)] text-[var(--uw-muted)]">{e}</span>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-[var(--uw-muted-2)] mt-1.5">Somente o dono e os e-mails convidados entram na sala.</p>
              </div>
            )}

            {/* ID da sala */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--uw-muted-2)] mb-1.5">ID da sala</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm font-mono font-semibold text-[var(--uw-brand-text)] tracking-wide">{roomName}</code>
                <button onClick={copyCode} className="shrink-0 px-3 py-2.5 rounded-xl border border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)] text-[var(--uw-text-2)] text-xs font-semibold transition flex items-center gap-1.5">
                  {copiedCode ? <><IconCheck /> Copiado</> : <><IconCopy /> Copiar</>}
                </button>
              </div>
            </div>

            {/* Link de convite */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--uw-muted-2)] mb-1.5">Link de convite</p>
              <div className="flex items-center gap-2">
                <input readOnly value={inviteLink} className="flex-1 min-w-0 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-xs text-[var(--uw-text)] outline-none font-mono" onFocus={(e) => e.target.select()} />
                <button onClick={copyInvite} className="shrink-0 px-4 py-2.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white text-xs font-semibold transition flex items-center gap-1.5">
                  {copied ? <><IconCheck /> Copiado</> : <><IconCopy /> Copiar</>}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[var(--uw-muted-2)] flex items-start gap-1.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              {roomInfo?.permanent ? "Sala permanente: somente a conta que a criou pode visualizar e acessar." : "Sala privada: só o dono e os e-mails convidados entram."} Quem entrar participa totalmente (câmera, tela e áudio).
            </p>
          </div>
        </div>
      )}

      {/* Limite free atingido */}
      {limitReached && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="uw-card rounded-3xl p-8 max-w-md w-full text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            </div>
            <h2 className="text-xl font-bold text-[var(--uw-brand-text)]">Limite do plano gratuito atingido</h2>
            <p className="text-sm text-[var(--uw-muted)] mt-2 leading-relaxed">
              No plano gratuito, as reuniões têm até 10 minutos de vídeo. Sua câmera foi desligada. Faça upgrade para reuniões ilimitadas.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/planos" className="flex-1 px-5 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition text-center">Conhecer os planos</Link>
              <button onClick={() => void leave()} className="flex-1 px-5 py-3 rounded-xl border border-[var(--uw-border)] text-[var(--uw-text-2)] font-semibold text-sm hover:bg-[var(--uw-surface-3)] transition">Sair da reunião</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </dialog>
  );
}

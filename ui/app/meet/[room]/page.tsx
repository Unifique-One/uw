"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMeetRoom } from "../../components/MeetRoomProvider";
import { MeetRoomView } from "../../components/MeetRoomView";
import { useAuth } from "../../lib/auth";

// Página de uma sala específica: /meet/<id>. Confere o acesso (dono ou
// convidado por e-mail), mostra o formulário de entrada (com preview de
// câmera) e, ao entrar, a view completa da sala.

type RoomInfo = { id: string; name?: string; permanent?: boolean; ownerEmail: string; isOwner: boolean; canAccess: boolean; invited: string[] };

const ic = { className: "w-5 h-5", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const IconCam = () => <svg {...ic}><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3z" /></svg>;
const IconCamOff = () => <svg {...ic}><path d="M2 2l20 20" /><path d="M7.5 7.5H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 1.5-.7M16 10l6-3v10l-4-2M9.5 9.5A2 2 0 0 0 11 13" /></svg>;
const IconMic = () => <svg {...ic}><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" /><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4" /></svg>;
const IconMicOff = () => <svg {...ic}><path d="M2 2l20 20" /><path d="M9 9v2a3 3 0 0 0 5 2.1M15 9V5a3 3 0 0 0-5.5-1.7M5 10v1a7 7 0 0 0 12 4.9M19 10v1a7 7 0 0 1-.6 2.8M12 18v4" /></svg>;

function toggleBtn(on: boolean) {
  return `w-12 h-12 rounded-full flex items-center justify-center transition border ${
    on ? "bg-white/15 text-white border-white/25 hover:bg-white/25" : "bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30"
  }`;
}

export default function MeetRoomPage() {
  const params = useParams();
  const room = typeof params?.room === "string" ? params.room : "";
  const { phase, join, error } = useMeetRoom();
  const { user, loading } = useAuth();

  const [info, setInfo] = useState<RoomInfo | null>(null);
  const [checking, setChecking] = useState(true);
  const [infoErr, setInfoErr] = useState("");
  const [name, setName] = useState("");
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [formError, setFormError] = useState("");
  const [preview, setPreview] = useState<MediaStream | null>(null);
  const [previewMsg, setPreviewMsg] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Nome padrão a partir da sessão.
  useEffect(() => {
    if (user?.name) setName((n) => n || user.name);
  }, [user]);

  // Checagem de acesso à sala (dono ou convidado).
  useEffect(() => {
    if (loading || !user || !room) return;
    let cancelled = false;
    setChecking(true);
    setInfoErr("");
    void (async () => {
      try {
        const r = await fetch(`/api/meet/rooms/${encodeURIComponent(room)}`, { credentials: "same-origin" });
        if (cancelled) return;
        if (r.status === 404) { setInfoErr("Sala não encontrada. Confira o link."); setChecking(false); return; }
        if (r.status === 401) { setInfoErr("Faça login para entrar nesta sala."); setChecking(false); return; }
        if (r.status === 403) { setInfoErr("Você não tem acesso a esta sala. Salas permanentes são privadas da conta que as criou."); setChecking(false); return; }
        if (!r.ok) { setInfoErr("Não foi possível carregar a sala."); setChecking(false); return; }
        const d = await r.json();
        if (cancelled) return;
        if (d && d.room) {
          setInfo(d.room as RoomInfo);
          if (!d.room.canAccess) setInfoErr("Você não foi convidado para esta sala.");
        } else {
          setInfoErr("Sala não encontrada.");
        }
      } catch {
        if (!cancelled) setInfoErr("Não foi possível carregar a sala.");
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loading, user, room]);

  // Preview da câmera (com fallback gracioso).
  useEffect(() => {
    if (!camOn || phase === "in-room") return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        setPreview(stream);
        setPreviewMsg("");
      } catch {
        if (!cancelled) { setPreview(null); setPreviewMsg("Câmera indisponível. Você pode entrar sem câmera."); }
      }
    })();
    return () => { cancelled = true; if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, [camOn, phase]);

  useEffect(() => { if (videoRef.current) videoRef.current.srcObject = preview; }, [preview]);

  function doJoin() {
    setFormError("");
    if (name.trim().length < 2) { setFormError("Informe seu nome para entrar."); return; }
    if (preview) { preview.getTracks().forEach((t) => t.stop()); setPreview(null); }
    void join(room, name.trim(), { camera: camOn, mic: micOn });
  }

  // Dentro da sala: view completa.
  if (phase === "in-room") return <MeetRoomView />;

  // Sem sessão (rede de segurança; o AppShell já protege a rota).
  if (!loading && !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="uw-card rounded-3xl p-8 max-w-md w-full text-center">
          <h1 className="text-lg font-bold text-[var(--uw-brand-text)]">Entre para usar o UW Meet</h1>
          <p className="text-sm text-[var(--uw-muted)] mt-2">Faça login com a conta convidada para esta sala.</p>
          <Link href={`/login?next=${encodeURIComponent(`/meet/${room}`)}`} className="mt-5 inline-block px-6 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition">Entrar</Link>
        </div>
      </div>
    );
  }

  // Carregando / checando acesso.
  if (loading || (checking && !infoErr)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--uw-border)] border-t-[var(--uw-accent)] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[var(--uw-muted)]">Carregando sala...</p>
        </div>
      </div>
    );
  }

  // Acesso negado / sala inexistente.
  if (infoErr) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="uw-card rounded-3xl p-8 max-w-md w-full text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          </div>
          <h1 className="text-lg font-bold text-[var(--uw-brand-text)]">{infoErr}</h1>
          <p className="text-sm text-[var(--uw-muted)] mt-2">Peça ao dono da sala para convidar o seu e-mail, ou confira o link recebido.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href={`/login?next=${encodeURIComponent(`/meet/${room}`)}`} className="px-5 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition">Entrar com outra conta</Link>
            <Link href="/meet" className="px-5 py-3 rounded-xl border border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)] text-[var(--uw-text-2)] font-semibold text-sm transition">Ir para o UW Meet</Link>
          </div>
        </div>
      </div>
    );
  }

  // Formulário de entrada.
  const connecting = phase === "connecting";
  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="uw-card rounded-3xl p-6 sm:p-8 w-full max-w-[1360px]">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
            <img src="/icons/uw-meet.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Meet</h1>
            <p className="text-xs text-[var(--uw-muted)]">Sala <span className="font-mono font-semibold">{room}</span>{info?.isOwner ? " • você é o dono" : ""}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr] gap-6">
          {/* Preview */}
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
            {camOn && preview ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
            ) : (
              <div className="text-center text-white/70">
                <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-2"><IconCamOff /></div>
                <p className="text-xs px-6">{previewMsg || "Câmera desligada"}</p>
              </div>
            )}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3">
              <button onClick={() => setCamOn((v) => !v)} className={toggleBtn(camOn)} title={camOn ? "Desligar câmera" : "Ligar câmera"} aria-label={camOn ? "Desligar câmera" : "Ligar câmera"}>
                {camOn ? <IconCam /> : <IconCamOff />}
              </button>
              <button onClick={() => setMicOn((v) => !v)} className={toggleBtn(micOn)} title={micOn ? "Silenciar" : "Ativar mic"} aria-label={micOn ? "Silenciar" : "Ativar mic"}>
                {micOn ? <IconMic /> : <IconMicOff />}
              </button>
            </div>
          </div>

          {/* Formulário */}
          <div className="flex flex-col justify-center gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--uw-text-2)] mb-1.5" htmlFor="meet-name">Nome para exibir</label>
              <input id="meet-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome"
                className="w-full rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]" />
            </div>

            {(formError || error) && (
              <div role="alert" className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-500">{formError || error}</div>
            )}

            <button onClick={doJoin} disabled={connecting}
              className="mt-1 px-5 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2">
              {connecting && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
              {connecting ? "Conectando..." : "Entrar na reunião"}
            </button>
            <p className="text-[11px] text-[var(--uw-muted-2)] text-center">
              Sala privada: só o dono e os convidados por e-mail entram.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

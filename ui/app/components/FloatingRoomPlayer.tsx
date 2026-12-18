"use client";
import { useCallback, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMeetRoom } from "./MeetRoomProvider";
import { MeetStage } from "./MeetStage";

// Janela flutuante da sala: aparece quando a reunião está ativa e o usuário
// navega para fora de /meet. Arrastável (canto inferior esquerdo por padrão,
// pode ir a qualquer lugar do monitor). Tela cheia incluída.

const PLAYER_W = 340;

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function IconExpand() {
  return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>;
}
function IconFullscreen() {
  return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>;
}
function IconClose() {
  return <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>;
}

export function FloatingRoomPlayer() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    phase, roomName, participants, remoteTracks, selfVideoTrack,
    camOn, micOn, toggleMic, toggleCam, leave,
    secondsLeft, limitReached, isFree,
  } = useMeetRoom();

  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  const active = phase === "in-room" && pathname !== "/meet" && !pathname.startsWith("/meet/");

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    const el = playerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const nx = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - dragRef.current.dx));
    const ny = Math.max(0, Math.min(window.innerHeight - 48, e.clientY - dragRef.current.dy));
    setPos({ x: nx, y: ny });
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    dragRef.current = null;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = playerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void el.requestFullscreen?.();
  }, []);

  if (!active) return null;

  const headerBtn = "p-1.5 rounded-lg hover:bg-white/20 transition text-white/90";

  return (
    <div
      ref={playerRef}
      className={`fixed z-50 rounded-2xl overflow-hidden shadow-2xl border border-[var(--uw-border)] bg-[var(--uw-surface)] ${pos ? "" : "bottom-4 left-4"}`}
      style={pos ? { left: pos.x, top: pos.y, width: PLAYER_W } : { width: PLAYER_W }}
    >
      {/* Cabeçalho (alça de arrastar) */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 bg-[var(--uw-brand)] text-white cursor-move select-none touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
          <span className="text-xs font-semibold truncate">{roomName}</span>
          <span className="text-[10px] text-white/70 shrink-0">{participants.length} na sala</span>
          {isFree && !limitReached && <span className="text-[10px] text-amber-300 shrink-0">{formatClock(secondsLeft)}</span>}
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
          <button onClick={toggleFullscreen} className={headerBtn} title="Tela cheia" aria-label="Tela cheia"><IconFullscreen /></button>
          <button onClick={() => void leave()} className={headerBtn} title="Sair da reunião" aria-label="Sair"><IconClose /></button>
        </div>
      </div>

      {/* Vídeos (grid compacto) */}
      <div className="bg-black p-1.5">
        <MeetStage
          remoteTracks={remoteTracks}
          selfVideoTrack={selfVideoTrack}
          camOn={camOn}
          gridStyle={{ gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))" }}
          tileClass="relative rounded-lg overflow-hidden bg-black aspect-video"
        />
      </div>

      {/* Controles */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[var(--uw-surface)]">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => void toggleMic()}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${micOn ? "bg-[var(--uw-surface-3)] text-[var(--uw-text)]" : "bg-rose-500/15 text-rose-500"}`}
          >
            {micOn ? "Mic" : "Mudo"}
          </button>
          <button
            onClick={() => void toggleCam()}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${camOn ? "bg-[var(--uw-surface-3)] text-[var(--uw-text)]" : "bg-rose-500/15 text-rose-500"}`}
          >
            {camOn ? "Câm" : "Câm off"}
          </button>
        </div>
        <button
          onClick={() => router.push("/meet")}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--uw-brand)] hover:opacity-90 text-white text-[11px] font-semibold transition"
        >
          <IconExpand /> Abrir sala
        </button>
      </div>
    </div>
  );
}

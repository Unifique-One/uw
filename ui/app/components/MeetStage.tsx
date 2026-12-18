"use client";
import { useEffect, useRef } from "react";
import type { StageTrack } from "./MeetRoomProvider";

// Renderiza os vídeos da sala (self + remotes) anexando as tracks do LiveKit.
// Usado pela view completa (/meet) e pelo player flutuante (modo compact).
// Somente uma instância fica montada por vez (o flutuante some em /meet),
// então cada track é anexada a um único container.

type Props = {
  remoteTracks: StageTrack[];
  selfVideoTrack: any;
  camOn?: boolean;
  selfLabel?: string;
  gridStyle?: React.CSSProperties;
  tileClass?: string;
  className?: string;
};

const DEFAULT_GRID: React.CSSProperties = { gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" };
const DEFAULT_TILE = "relative rounded-2xl overflow-hidden bg-black aspect-video uw-card";

export function MeetStage({
  remoteTracks, selfVideoTrack, camOn = true, selfLabel = "Você",
  gridStyle, tileClass = DEFAULT_TILE, className,
}: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const selfRef = useRef<HTMLDivElement>(null);
  const remoteEls = useRef<Map<string, HTMLElement>>(new Map());
  const selfEl = useRef<HTMLElement | null>(null);

  // Tracks remotas: anexa as novas, remove as que saíram.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const keys = new Set(remoteTracks.map((t) => t.key));
    remoteEls.current.forEach((el, k) => {
      if (!keys.has(k)) {
        try { el.remove(); } catch { /* ignore */ }
        remoteEls.current.delete(k);
      }
    });
    remoteTracks.forEach((t) => {
      if (remoteEls.current.has(t.key)) return;
      let el: HTMLElement;
      try {
        el = t.track.attach();
      } catch {
        return;
      }
      if (t.isAudio) {
        el.style.display = "none"; // áudio toca sem tile visível
      } else {
        el.className = tileClass;
        if (el instanceof HTMLVideoElement) el.playsInline = true;
      }
      grid.appendChild(el);
      remoteEls.current.set(t.key, el);
    });
  }, [remoteTracks, tileClass]);

  // Track de vídeo local (self-view).
  useEffect(() => {
    const self = selfRef.current;
    if (!self) return;
    if (selfEl.current) {
      try { selfEl.current.remove(); } catch { /* ignore */ }
      selfEl.current = null;
    }
    if (selfVideoTrack && camOn) {
      try {
        const el = selfVideoTrack.attach();
        el.className = "w-full h-full object-cover";
        el.muted = true;
        el.playsInline = true;
        self.appendChild(el);
        selfEl.current = el;
      } catch { /* ignore */ }
    }
  }, [selfVideoTrack, camOn]);

  // Cleanup total ao desmontar.
  useEffect(() => {
    return () => {
      remoteEls.current.forEach((el) => { try { el.remove(); } catch { /* ignore */ } });
      remoteEls.current.clear();
      if (selfEl.current) {
        try { selfEl.current.remove(); } catch { /* ignore */ }
        selfEl.current = null;
      }
    };
  }, []);

  const showSelf = camOn && !!selfVideoTrack;

  return (
    <div className={className}>
      <div className="grid gap-2 sm:gap-3 w-full content-start" style={gridStyle || DEFAULT_GRID}>
        {showSelf && (
          <div className={tileClass}>
            <div ref={selfRef} className="w-full h-full" />
            <span className="absolute bottom-1.5 left-1.5 text-[10px] sm:text-[11px] bg-black/60 text-white px-1.5 py-0.5 rounded-md">
              {selfLabel}
            </span>
          </div>
        )}
        {/* Wrapper com display:contents faz os vídeos anexados participarem do grid */}
        <div ref={gridRef} className="contents" />
      </div>
    </div>
  );
}

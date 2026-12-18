"use client";

import { useEffect, useRef, useState } from "react";
import type { Track } from "livekit-client";
import { useMeetRoom } from "./MeetRoomProvider";

function Media({ track, local = false, screen = false }: {
  track: Track; local?: boolean; screen?: boolean;
}) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.attach();
    if (local) el.muted = true;
    if (el instanceof HTMLVideoElement) {
      el.playsInline = true;
      el.style.objectFit = screen ? "contain" : "cover";
      if (local) el.style.transform = "scaleX(-1)";
    }
    holder.current?.appendChild(el);
    return () => { track.detach(el); el.remove(); };
  }, [track, local, screen]);
  return <div className={track.kind === "audio" ? "hidden" : "meet-feed"} ref={holder} />;
}

export function MeetingGrid() {
  const { participants, remoteTracks, selfVideoTrack, camOn, micOn } = useMeetRoom();
  const [pinned, setPinned] = useState("");
  const cameras = remoteTracks.filter(t => !t.isAudio && t.track.source !== "screen_share");
  const shares = remoteTracks.filter(t => !t.isAudio && t.track.source === "screen_share");
  const tiles = [
    ...shares.map(t => ({ id: "screen:"+t.key, name: t.label, track: t.track, screen: true, mic: true, speaking: false, local: false })),
    ...participants.map(p => ({
      id: "person:"+p.identity, name:p.identity, local:p.isLocal, screen:false,
      speaking:p.speaking, mic:p.isLocal ? micOn : p.mic,
      track:p.isLocal ? (camOn && selfVideoTrack) : p.camera && cameras.find(t => t.label === p.identity)?.track,
    })),
  ];
  const focus = tiles.find(t => t.id === pinned) ?? (pinned !== "grid" && shares.length ? tiles[0] : undefined);
  return (
    <div className="meet-grid" data-count={Math.min(tiles.length, 5)} data-focus={!!focus}>
      {remoteTracks.filter(t => t.isAudio).map(t => <Media key={t.key} track={t.track} />)}
      {tiles.map(t => {
        const focused = focus?.id === t.id;
        const initials = t.name.split("@")[0].split(/[ ._-]+/).slice(0,2).map(v => v[0]).join("").toUpperCase();
        return (
          <article key={t.id} className="meet-tile" data-focus={focused} data-speaking={!!t.speaking} aria-label={t.name}>
            {t.track ? <Media track={t.track} local={t.local} screen={t.screen} /> :
              <span className="meet-avatar" aria-hidden="true">{initials || "?"}</span>}
            <div className="meet-caption">
              {!t.mic && <svg aria-label="Microfone desligado" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M2 2l20 20M9 9v3a3 3 0 004 3M9 5a3 3 0 016-1v6M5 10v2a7 7 0 0011 6M12 19v3" /></svg>}
              <span className="truncate">{t.screen ? "Tela de " : ""}{t.name}{t.local ? " (você)" : ""}</span>
              {t.speaking && <span className="meet-voice" aria-label="Falando"><i/><i/><i/></span>}
            </div>
            {tiles.length > 1 && <button className="meet-pin" aria-label={(focused ? "Desafixar " : "Fixar ")+t.name}
              aria-pressed={focused} onClick={() => setPinned(focused ? "grid" : t.id)}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                <path d="M15 3l6 6-3 1-4 5v4l-9-9h4l5-4zM9 15l-6 6"/>
                {focused && <path d="M3 3l18 18"/>}
              </svg>
            </button>}
          </article>
        );
      })}
    </div>
  );
}

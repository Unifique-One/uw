"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// Sala do Meet em contexto GLOBAL: a conexão LiveKit vive aqui (não na página),
// então continua ativa quando o usuário navega para outras telas. A view
// completa fica em /meet; fora dela, o FloatingRoomPlayer mostra a sala
// minimizada (arrastável). Somente uma view renderiza os vídeos por vez.

export type MeetPhase = "idle" | "connecting" | "in-room" | "error";

export type StageTrack = {
  key: string;
  track: any; // livekit-client Track (import dinâmico, tipado como any)
  isAudio: boolean;
  label: string;
};

export type MeetParticipant = { identity: string; isLocal: boolean; speaking?: boolean; mic?: boolean; camera?: boolean };

import { appendChat, decodeChat, maxLength, type ChatMessage } from "./chatProtocol";

type MeetRoomValue = {
  phase: MeetPhase;
  roomName: string;
  displayName: string;
  error: string;
  status: string;
  micOn: boolean;
  camOn: boolean;
  screenOn: boolean;
  participants: MeetParticipant[];
  remoteTracks: StageTrack[];
  selfVideoTrack: any;
  isHost: boolean;
  hostIdentity: string | null;
  secondsLeft: number;
  limitReached: boolean;
  freeLimitSec: number;
  isFree: boolean;
  join: (roomName: string, displayName: string, opts?: { camera?: boolean; mic?: boolean }) => Promise<void>;
  leave: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCam: () => Promise<void>;
  toggleScreen: () => Promise<void>;
  chatMessages: ChatMessage[];
  sendChat: (text: string, reply?: string) => Promise<boolean>;
};

// Limite de vídeo do plano gratuito: 10 minutos por reunião.
export const FREE_LIMIT_SEC = 600;

const MeetRoomContext = createContext<MeetRoomValue | null>(null);

export function useMeetRoom(): MeetRoomValue {
  const ctx = useContext(MeetRoomContext);
  if (!ctx) throw new Error("useMeetRoom precisa estar dentro de MeetRoomProvider");
  return ctx;
}

// Lê a track de vídeo local (câmera) das publicações do participante local.
function extractLocalVideoTrack(room: any): any {
  try {
    const lp = room?.localParticipant;
    if (!lp) return null;
    const pubs = lp.videoTrackPublications || lp.trackPublications;
    if (!pubs) return null;
    const it = pubs instanceof Map ? Array.from(pubs.values()) : Object.values(pubs);
    for (const pub of it as any[]) {
      if (pub?.track && (pub.source === "camera")) return pub.track;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function MeetRoomProvider({ children, isFree }: { children: React.ReactNode; isFree: boolean }) {
  const roomRef = useRef<any>(null);
  const [phase, setPhase] = useState<MeetPhase>("idle");
  const [secondsLeft, setSecondsLeft] = useState(FREE_LIMIT_SEC);
  const [limitReached, setLimitReached] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenOn, setScreenOn] = useState(false);
  const [participants, setParticipants] = useState<MeetParticipant[]>([]);
  const [remoteTracks, setRemoteTracks] = useState<StageTrack[]>([]);
  const [selfVideoTrack, setSelfVideoTrack] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [hostIdentity, setHostIdentity] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // O histórico persiste no UW e é sincronizado para novos participantes.
  useEffect(() => {
    if (phase !== "in-room" || !roomName) return;
    let live = true;
    const load = async () => {
      try {
        const r = await fetch(`/api/meet/rooms/${encodeURIComponent(roomName)}/messages`, { credentials: "same-origin", cache: "no-store" });
        if (!r.ok) return;
        const d = await r.json();
        if (!live || !Array.isArray(d.messages)) return;
        setChatMessages(prev => d.messages.reduce((list: ChatMessage[], m: ChatMessage) => appendChat(list, m), prev));
      } catch { /* mantém as mensagens já disponíveis e tenta novamente */ }
    };
    void load();
    const timer = window.setInterval(() => void load(), 3000);
    return () => { live = false; window.clearInterval(timer); };
  }, [phase, roomName]);

  const refreshSelfTrack = useCallback(() => {
    const t = extractLocalVideoTrack(roomRef.current);
    setSelfVideoTrack(t);
    return t;
  }, []);

  const leave = useCallback(async () => {
    try {
      await roomRef.current?.disconnect();
    } catch {
      /* ignore */
    }
    roomRef.current = null;
    setPhase("idle");
    setRemoteTracks([]);
    setParticipants([]);
    setSelfVideoTrack(null);
    setIsHost(false);
    setHostIdentity(null);
    setChatMessages([]);
    setStatus("");
    setError("");
  }, []);

  const join = useCallback(async (rn: string, dn: string, opts?: { camera?: boolean; mic?: boolean }) => {
    setError("");
    setPhase("connecting");
    setStatus("");
    try {
      const res = await fetch("/api/meet/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: rn.trim() || "geral", identity: dn.trim() || undefined }),
      });
      if (!res.ok) {
        let serverMsg = "";
        try { const d = await res.json(); serverMsg = (d && d.error) || ""; } catch { /* ignore */ }
        if (res.status === 401) throw new Error("Faça login para entrar na reunião.");
        if (res.status === 403) throw new Error(serverMsg || "Você não foi convidado para esta sala.");
        if (res.status === 404) throw new Error("Sala não encontrada. Confira o link ou o código.");
        throw new Error(serverMsg || "Não foi possível entrar na reunião.");
      }
      const data = await res.json();
      const { token, url } = data;
      if (!token || !url) throw new Error("Resposta de acesso inválida");

      const lk: any = await import("livekit-client");
      const { Room, RoomEvent } = lk;

      const room = new Room();
      roomRef.current = room;

      // A presença independe da publicação de áudio ou vídeo.
      const syncPeople = () => {
        if (roomRef.current !== room) return;
        const people = [room.localParticipant, ...room.remoteParticipants.values()];
        setParticipants(people.map(p => ({
          identity: p.identity, isLocal: p === room.localParticipant,
          speaking: p.isSpeaking, mic: p.isMicrophoneEnabled, camera: p.isCameraEnabled,
        })));
        setScreenOn(room.localParticipant.isScreenShareEnabled);
      };
      for (const event of [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected,
        RoomEvent.ActiveSpeakersChanged, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted,
        RoomEvent.TrackPublished, RoomEvent.TrackUnpublished, RoomEvent.LocalTrackPublished,
        RoomEvent.LocalTrackUnpublished]) room.on(event, syncPeople);

      room.on(RoomEvent.TrackSubscribed, (track: any, publication: any, participant: any) => {
        const ident = participant?.identity || "participante";
        const key = `${ident}-${publication?.sid || track?.sid || Math.random().toString(36).slice(2)}`;
        const isAudio = track.kind === "audio";
        setRemoteTracks((prev) => (prev.some((t) => t.key === key) ? prev : [...prev, { key, track, isAudio, label: ident }]));
        syncPeople();
      });

      room.on(RoomEvent.TrackUnsubscribed, (track: any, publication: any, participant: any) => {
        const ident = participant?.identity || "";
        const key = `${ident}-${publication?.sid || track?.sid || ""}`;
        setRemoteTracks((prev) => prev.filter((t) => t.key !== key));
      });

      room.on(RoomEvent.ParticipantDisconnected, (participant: any) => {
        const ident = participant?.identity;
        setParticipants((prev) => prev.filter((p) => p.identity !== ident));
        setRemoteTracks((prev) => prev.filter((t) => t.label !== ident));
      });

      // Chat da sala: mensagens chegam via data channel (topic "uw-chat").
      setChatMessages([]);
      room.on(RoomEvent.DataReceived, (data: Uint8Array, participant: {name?: string; identity: string} | undefined, _kind: unknown, topic?: string) => {
        if (roomRef.current !== room || topic !== "uw-chat" || !participant) return;
        const message = decodeChat(data, participant.name || participant.identity || "Participante");
        if (message) setChatMessages(prev => appendChat(prev, message));
      });

      room.on(RoomEvent.Disconnected, () => {
        if (roomRef.current !== room) return;
        roomRef.current = null;
        setPhase("idle");
        setRemoteTracks([]);
        setParticipants([]);
        setSelfVideoTrack(null);
        setIsHost(false);
        setHostIdentity(null);
        setChatMessages([]);
        setStatus("Você saiu da reunião.");
      });

      await room.connect(url, token);

      const myIdentity = room.localParticipant?.identity || dn.trim() || "você";
      // Anfitrião = primeiro participante da sala (quem a criou).
      const remoteCount = room.remoteParticipants?.size ?? 0;
      const iAmHost = remoteCount === 0;
      setIsHost(iAmHost);
      setHostIdentity(iAmHost ? myIdentity : null);
      syncPeople();
      setRoomName(rn.trim() || "geral");
      setDisplayName(dn.trim());
      setSecondsLeft(FREE_LIMIT_SEC);
      setLimitReached(false);
      setPhase("in-room");

      // Respeta as escolhas do lobby (entrar sem câmera/mic é permitido).
      const wantMic = opts?.mic !== false;
      const wantCam = opts?.camera !== false;
      if (wantMic) {
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
          setMicOn(true);
        } catch {
          setMicOn(false);
        }
      } else {
        setMicOn(false);
      }
      if (wantCam) {
        try {
          await room.localParticipant.setCameraEnabled(true);
          setCamOn(true);
        } catch {
          setCamOn(false);
        }
      } else {
        setCamOn(false);
      }
      // A track de câmera local pode levar um instante para publicar.
      refreshSelfTrack();
      setTimeout(refreshSelfTrack, 700);
      setTimeout(refreshSelfTrack, 1600);
    } catch (e: any) {
      const msg = String(e?.message || "");
      if (/ice|media|candidate|stun|turn|dtls|sdp|timeout|network|connect|fetch|websocket|signal|resolve|enotfound/i.test(msg)) {
        setError("Não foi possível conectar à reunião. Verifique sua conexão à internet e tente novamente.");
      } else {
        setError(msg || "Não foi possível iniciar a reunião. Tente novamente.");
      }
      try {
        await roomRef.current?.disconnect();
      } catch {
        /* ignore */
      }
      roomRef.current = null;
      setPhase("error");
    }
  }, [refreshSelfTrack]);

  const toggleMic = useCallback(async () => {
    const lp = roomRef.current?.localParticipant;
    if (!lp) return;
    try {
      const next = !micOn;
      await lp.setMicrophoneEnabled(next);
      setMicOn(next);
    } catch {
      /* ignore */
    }
  }, [micOn]);

  const toggleCam = useCallback(async () => {
    const lp = roomRef.current?.localParticipant;
    if (!lp) return;
    try {
      const next = !camOn;
      await lp.setCameraEnabled(next);
      setCamOn(next);
      if (!next) setSelfVideoTrack(null);
      else {
        refreshSelfTrack();
        setTimeout(refreshSelfTrack, 700);
      }
    } catch {
      /* ignore */
    }
  }, [camOn, refreshSelfTrack]);

  const toggleScreen = useCallback(async () => {
    const lp = roomRef.current?.localParticipant;
    if (!lp) return;
    try {
      const next = !screenOn;
      await lp.setScreenShareEnabled(next);
      setScreenOn(next);
    } catch {
      /* ignore */
    }
  }, [screenOn]);

  // Envia mensagem para o chat da sala (data channel, topic "uw-chat").
  const sendChat = useCallback(async (text: string, reply?: string) => {
    const t = text.trim();
    const room = roomRef.current;
    if (!t || t.length > maxLength || room?.state !== "connected") return false;
    try {
      const id = crypto.randomUUID();
      const response = await fetch(`/api/meet/rooms/${encodeURIComponent(roomName)}/messages`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, text: t, reply, name: displayName || "" }),
      });
      if (!response.ok) return false;
      const data = new TextEncoder().encode(JSON.stringify({ id, t, reply }));
      await room.localParticipant.publishData(data, { topic: "uw-chat", reliable: true });
      if (roomRef.current !== room || room.state !== "connected") return false;
      const message = {id, sender: displayName || "Você", text: t, ts: Date.now(), self: true, reply};
      setChatMessages(prev => appendChat(prev, message));
      return true;
    } catch { return false; }
  }, [displayName, roomName]);

  // Limite free (10 min): contagem regressiva enquanto estiver na sala.
  useEffect(() => {
    if (phase !== "in-room" || !isFree || limitReached) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [phase, isFree, limitReached]);

  // Ao zerar: desliga o vídeo e marca o limite atingido.
  useEffect(() => {
    if (phase === "in-room" && isFree && secondsLeft === 0 && !limitReached) {
      setLimitReached(true);
      try {
        roomRef.current?.localParticipant?.setCameraEnabled(false);
      } catch {
        /* ignore */
      }
      setCamOn(false);
    }
  }, [phase, isFree, secondsLeft, limitReached]);

  // Cleanup ao desmontar o provider (logout/unload).
  useEffect(() => {
    return () => {
      try {
        roomRef.current?.disconnect();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return (
    <MeetRoomContext.Provider
      value={{
        phase, roomName, displayName, error, status,
        micOn, camOn, screenOn,
        participants, remoteTracks, selfVideoTrack,
        isHost, hostIdentity,
        secondsLeft, limitReached, freeLimitSec: FREE_LIMIT_SEC, isFree,
        chatMessages, sendChat,
        join, leave, toggleMic, toggleCam, toggleScreen,
      }}
    >
      {children}
    </MeetRoomContext.Provider>
  );
}

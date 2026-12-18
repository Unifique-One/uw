"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMeetRoom } from "../components/MeetRoomProvider";
import { MeetRoomView } from "../components/MeetRoomView";
import { useAuth } from "../lib/auth";

type MeetRoom = { id: string; name: string; permanent: boolean; createdAt: string };

// UW Meet - entrada: criar uma reunião privada (o backend gera um ID único de
// 12 caracteres e a URL /meet/<id>) ou entrar com o código de um convite.
// Quando o usuário já está na reunião, mostra a view completa da sala.

export default function MeetPage() {
  const { phase } = useMeetRoom();
  if (phase === "in-room") return <MeetRoomView />;
  return <MeetEntry />;
}

function MeetEntry() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [rooms, setRooms] = useState<MeetRoom[]>([]);
  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [roomsError, setRoomsError] = useState("");
  const [permanentName, setPermanentName] = useState("");
  const [creatingPermanent, setCreatingPermanent] = useState(false);
  const canCreatePermanent = user?.email?.toLowerCase().endsWith("@redeunique.com.br") ?? false;

  // Link antigo ?room=<id> -> /meet/<id>.
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const r = q.get("room");
      if (r) router.replace(`/meet/${encodeURIComponent(r)}`);
    } catch { /* ignore */ }
  }, [router]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/meet/rooms", { credentials: "same-origin", cache: "no-store" })
      .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "Salas indisponíveis"); return d; })
      .then(d => { if (active) { setRooms(Array.isArray(d.rooms) ? d.rooms : []); setRoomsLoaded(true); } })
      .catch(e => { if (active) setRoomsError(e instanceof Error ? e.message : "Salas indisponíveis"); });
    return () => { active = false; };
  }, [user]);

  async function createRoom() {
    setCreating(true);
    setError("");
    try {
      const r = await fetch("/api/meet/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: "{}",
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d && d.error) || "Falha ao criar a sala");
      const id = d && d.room && d.room.id;
      if (!id) throw new Error("Resposta inválida ao criar a sala");
      router.push(`/meet/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao criar a sala");
      setCreating(false);
    }
  }

  async function createPermanentRoom() {
    const name = permanentName.trim();
    if (!name || creatingPermanent) return;
    setCreatingPermanent(true); setError("");
    try {
      const r = await fetch("/api/meet/rooms/permanent", { method:"POST", credentials:"same-origin", headers:{"Content-Type":"application/json"}, body:JSON.stringify({name}) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Falha ao criar sala permanente");
      router.push(`/meet/${encodeURIComponent(d.room.id)}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao criar sala permanente"); setCreatingPermanent(false); }
  }

  function joinByCode() {
    const c = code.trim();
    if (!c) { setError("Informe o código da sala."); return; }
    router.push(`/meet/${encodeURIComponent(c)}`);
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--uw-border)] border-t-[var(--uw-accent)] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="uw-card rounded-3xl p-8 max-w-md w-full text-center">
          <h1 className="text-lg font-bold text-[var(--uw-brand-text)]">Entre para usar o UW Meet</h1>
          <p className="text-sm text-[var(--uw-muted)] mt-2">Reuniões privadas exigem uma conta Unifique Workspace.</p>
          <Link href="/login?next=/meet" className="mt-5 inline-block px-6 py-3 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 text-white font-semibold text-sm transition">Entrar</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-6">
      <div className="uw-card rounded-3xl p-6 sm:p-8 max-w-3xl w-full">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[var(--uw-surface-3)] flex items-center justify-center shrink-0">
            <img src="/icons/uw-meet.svg" alt="" className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--uw-brand-text)]">UW Meet</h1>
            <p className="text-xs text-[var(--uw-muted)]">Reuniões privadas, hospedadas na infraestrutura Unifique.</p>
          </div>
        </div>

        <button onClick={() => void createRoom()} disabled={creating}
          className="w-full px-5 py-3.5 rounded-xl bg-[var(--uw-brand)] hover:opacity-90 disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2">
          {creating && <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
          {creating ? "Criando reunião..." : "Criar nova reunião"}
        </button>
        <p className="text-[11px] text-[var(--uw-muted-2)] mt-2 text-center">
          Cada reunião ganha um ID único e um link próprio. Você convida quem puder entrar.
        </p>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-[var(--uw-border)]" />
          <span className="text-[11px] uppercase tracking-wide text-[var(--uw-muted-2)]">ou</span>
          <div className="h-px flex-1 bg-[var(--uw-border)]" />
        </div>

        <label className="block text-xs font-semibold text-[var(--uw-text-2)] mb-1.5" htmlFor="meet-code">Entrar com código de convite</label>
        <div className="flex gap-2">
          <input id="meet-code" value={code} onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") joinByCode(); }}
            placeholder="ex.: k3j4h5g6f7q1"
            className="flex-1 min-w-0 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-4 py-2.5 text-sm font-mono text-[var(--uw-text)] placeholder-[var(--uw-muted-2)] outline-none focus:border-[var(--uw-accent)]" />
          <button onClick={joinByCode} className="shrink-0 px-5 py-2.5 rounded-xl border border-[var(--uw-border)] hover:bg-[var(--uw-surface-3)] text-[var(--uw-text-2)] font-semibold text-sm transition">
            Entrar
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-500">{error}</div>
        )}

        <p className="text-[11px] text-[var(--uw-muted-2)] mt-5 text-center">
          No plano gratuito, reuniões têm até 10 minutos de vídeo.
        </p>

        <section className="mt-8 border-t border-[var(--uw-border)] pt-6" aria-labelledby="meet-rooms-title">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div><h2 id="meet-rooms-title" className="text-base font-bold text-[var(--uw-brand-text)]">Salas permanentes</h2><p className="text-xs text-[var(--uw-muted)] mt-1">Espaços fixos para as equipes da Rede Unifique.</p></div>
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-[var(--uw-brand-soft)] text-[var(--uw-brand-text)] text-[10px] font-semibold">redeunique.com.br</span>
          </div>
          {roomsError && <p className="text-xs text-rose-500 mb-3" role="status">{roomsError}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            {["Datacenter", "Privado", "Especialista", "Sala de Guerra"].map(name => {
              const room = rooms.find(r => r.permanent && r.name === name);
              return <button key={name} disabled={!room} onClick={() => room && router.push(`/meet/${encodeURIComponent(room.id)}`)} className="group text-left rounded-2xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] p-4 transition hover:border-[var(--uw-blue)] hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
                <span className="flex items-center justify-between gap-2"><strong className="text-sm text-[var(--uw-brand-text)]">{name}</strong><span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" /></span>
                <span className="block text-xs text-[var(--uw-muted)] mt-1">Sala fixa · acesso corporativo</span>
              </button>;
            })}
            {rooms.filter(r => r.permanent && !["Datacenter","Privado","Especialista","Sala de Guerra"].includes(r.name)).map(room=><button key={room.id} onClick={()=>router.push(`/meet/${encodeURIComponent(room.id)}`)} className="text-left rounded-2xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] p-4 transition hover:border-[var(--uw-blue)] hover:shadow-md"><span className="flex items-center justify-between gap-2"><strong className="text-sm text-[var(--uw-brand-text)]">{room.name}</strong><span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true"/></span><span className="block text-xs text-[var(--uw-muted)] mt-1">Sala permanente · acesso corporativo</span></button>)}
          </div>
          {canCreatePermanent && <form onSubmit={e=>{e.preventDefault();void createPermanentRoom()}} className="mt-4 flex flex-col sm:flex-row gap-2">
            <input required maxLength={80} value={permanentName} onChange={e=>setPermanentName(e.target.value)} placeholder="Nome da nova sala permanente" aria-label="Nome da nova sala permanente" className="flex-1 min-w-0 rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] px-3 py-2.5 text-sm" />
            <button disabled={creatingPermanent||!permanentName.trim()} className="rounded-xl bg-[var(--uw-brand)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{creatingPermanent?"Criando…":"Criar sala permanente"}</button>
          </form>}
          {roomsLoaded && rooms.length === 0 && !roomsError && <p className="mt-3 text-xs text-[var(--uw-muted-2)]">Salas permanentes disponíveis apenas para contas @redeunique.com.br.</p>}
        </section>
      </div>
    </div>
  );
}

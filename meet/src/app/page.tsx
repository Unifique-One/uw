'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  DisconnectButton, GridLayout, ParticipantTile, RoomAudioRenderer, RoomContext,
  StartAudio, TrackToggle, useConnectionState, useTracks,
} from '@livekit/components-react';
import { ConnectionState, DisconnectReason, Room, RoomEvent, Track } from 'livekit-client';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import MonitorHeartOutlined from '@mui/icons-material/MonitorHeartOutlined';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';

const TOKEN_ENDPOINT = '/api/token';

type User = { user: string; role: string };

const ROOMS = [
  { id: 'privado', name: 'PRIVADO', description: 'Reuniões da direção', icon: LockOutlined },
  { id: 'analistas', name: 'ANALISTAS', description: 'Alinhamentos da equipe de análise', icon: InsightsOutlined },
  { id: 'war-room', name: 'WAR ROOM', description: 'Operações críticas e incidentes', icon: MonitorHeartOutlined },
  { id: 'suporte', name: 'SUPORTE', description: 'Atendimento e suporte técnico', icon: HeadsetMicOutlined },
  { id: 'reuniao-geral', name: 'REUNIÃO GERAL', description: 'Encontros de toda a equipe', icon: GroupsOutlined },
];

function Meeting({ name }: { name: string }) {
  const connection = useConnectionState();
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
    { source: Track.Source.ScreenShare, withPlaceholder: false },
  ]);
  const [mediaError, setMediaError] = useState('');
  const handleMediaError = () => setMediaError('Verifique as permissões do navegador para usar a câmera ou o microfone.');

  return (
    <main className="meeting" data-lk-theme="default">
      <div className="meeting-top">
        <div className="meeting-title">
          <span className="meeting-room-badge"><VideocamOutlined fontSize="inherit" /> {name}</span>
          <span className={`meeting-status ${connection === ConnectionState.Connected ? 'ok' : 'warn'}`}>
            <span className="dot" />
            {connection === ConnectionState.Connected ? 'Conectado' : 'Reconectando'}
          </span>
        </div>
        <p className="meeting-sub">Reunião segura do datacenter Unifique</p>
      </div>
      <div className="meeting-grid">
        <GridLayout tracks={tracks}><ParticipantTile /></GridLayout>
      </div>
      <RoomAudioRenderer />
      <StartAudio label="Ativar áudio" />
      {mediaError && <p className="media-error" role="alert">{mediaError}</p>}
      <div className="meeting-controls">
        <TrackToggle source={Track.Source.Microphone} onDeviceError={handleMediaError} onChange={() => setMediaError('')}>Microfone</TrackToggle>
        <TrackToggle source={Track.Source.Camera} onDeviceError={handleMediaError} onChange={() => setMediaError('')}>Câmera</TrackToggle>
        <TrackToggle source={Track.Source.ScreenShare} onDeviceError={handleMediaError} onChange={() => setMediaError('')}>Compartilhar tela</TrackToggle>
        <DisconnectButton>Sair da reunião</DisconnectButton>
      </div>
    </main>
  );
}

function LoginCard({ onLoggedIn }: { onLoggedIn: (u: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Falha ao entrar.');
      onLoggedIn({ user: data.user, role: data.role });
    } catch (err: any) {
      setError(err.message || 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/unifique-meet.png" alt="Unifique Meet" className="auth-logo-img" />
          <div className="auth-brand-name">UNIFIQUE MEET</div>
        </div>
        <p className="auth-sub">Acesse com sua conta @unifique.cloud.</p>
        <form onSubmit={submit} className="auth-form">
          <label className="field-label" htmlFor="username">Usuário</label>
          <div className="field-wrap">
            <span className="field-icon"><PersonOutlineRounded fontSize="inherit" /></span>
            <input id="username" className="field-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="nome@unifique.cloud" autoComplete="username" required />
          </div>
          <label className="field-label" htmlFor="password">Senha</label>
          <div className="field-wrap">
            <span className="field-icon"><LockOutlined fontSize="inherit" /></span>
            <input id="password" className="field-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" autoComplete="current-password" required />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'} <ArrowForwardRounded fontSize="inherit" />
          </button>
        </form>
      </div>
      <p className="auth-footer">Unifique Telecomunicações</p>
    </div>
  );
}

export default function UnifiqueMeet() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState(ROOMS[0]);
  const [displayName, setDisplayName] = useState('');
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const roomRef = useRef<Room | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/auth/me', { cache: 'no-store' });
        if (r.ok) {
          const d = await r.json();
          setUser({ user: d.user, role: d.role });
          setDisplayName(d.user || '');
        }
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  useEffect(() => () => {
    requestRef.current?.abort();
    const room = roomRef.current;
    roomRef.current = null;
    void room?.disconnect();
  }, []);

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (roomRef.current || requestRef.current) return;
    const name = displayName.trim() || user?.user || '';
    if (!name) { setError('Informe seu nome.'); return; }

    const request = new AbortController();
    requestRef.current = request;
    let room: Room | undefined;
    setJoining(true);
    setError('');

    try {
      const response = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_name: selectedRoom.id, participant_name: name }),
        signal: request.signal,
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível obter acesso.');
      if (typeof data.participant_token !== 'string' || typeof data.server_url !== 'string') {
        throw new Error('Resposta inválida do servidor.');
      }
      if (request.signal.aborted) return;

      room = new Room({ adaptiveStream: true, dynacast: true });
      const connectingRoom = room;
      roomRef.current = room;
      room.on(RoomEvent.Disconnected, (reason) => {
        if (roomRef.current !== connectingRoom) return;
        roomRef.current = null;
        setActiveRoom(null);
        if (reason !== DisconnectReason.CLIENT_INITIATED) {
          setError('A conexão com a sala foi encerrada. Tente entrar novamente.');
        }
      });
      let connectTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          room.connect(data.server_url, data.participant_token),
          new Promise<never>((_, reject) => {
            connectTimer = setTimeout(() => {
              reject(new Error('Tempo limite ao conectar. Verifique a rede e tente novamente.'));
            }, 30000);
          }),
        ]);
      } finally {
        if (connectTimer) clearTimeout(connectTimer);
      }
      if (!request.signal.aborted && roomRef.current === room) {
        setActiveRoom(room);
      }
    } catch (failure: any) {
      if (roomRef.current === room) roomRef.current = null;
      void room?.disconnect();
      if (!request.signal.aborted) {
        setError(failure?.message || 'Não foi possível entrar na sala. Verifique sua conexão e tente novamente.');
      }
    } finally {
      if (requestRef.current === request) requestRef.current = null;
      if (!request.signal.aborted) setJoining(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setActiveRoom(null);
  }

  if (checking) {
    return (
      <div className="loading-screen">
        <img src="/unifique-meet.png" alt="Unifique Meet" className="loading-logo-img" />
        <div className="loading-sub">Carregando...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginCard onLoggedIn={(u) => { setUser(u); setDisplayName(u.user); }} />;
  }

  return (
    <div className="site">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-mark">
            <img src="/unifique-meet.png" alt="Unifique Meet" className="brand-logo-img" />
          </div>
          <div className="topbar-right">
            <div className="user-pill">
              <span className="user-avatar">{(user.user || 'U').charAt(0).toUpperCase()}</span>
              <span className="user-name">{user.user}</span>
            </div>
            <button className="btn-ghost" onClick={logout} title="Sair">
              <LogoutRounded fontSize="inherit" />
              <span className="btn-ghost-text">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {activeRoom ? (
        <RoomContext.Provider value={activeRoom}>
          <Meeting name={selectedRoom.name} />
        </RoomContext.Provider>
      ) : (
        <main className="main-wrap">
          <section className="hero-panel">
            <div className="hero-panel-inner">
              <span className="eyebrow"><VideocamOutlined fontSize="inherit" /> Datacenter Unifique</span>
              <h1 className="hero-title">Conecte sua equipe<br />com <span className="accent-word">segurança.</span></h1>
              <p className="hero-lead">Salas de videoconferência internas para operações, suporte e reuniões da Unifique.</p>
              <div className="hero-stats">
                <div className="stat"><span className="stat-num">5</span><span className="stat-label">Salas disponíveis</span></div>
                <div className="stat"><span className="stat-num">HD</span><span className="stat-label">Áudio e vídeo</span></div>
                <div className="stat"><span className="stat-num">100%</span><span className="stat-label">Interno e seguro</span></div>
              </div>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="visual-card">
                <div className="visual-card-head">
                  <span className="visual-dots"><i /><i /><i /></span>
                  <span className="visual-label">Unifique Meet</span>
                </div>
                <div className="visual-card-body">
                  <div className="visual-main"><VideocamOutlined /></div>
                  <div className="visual-tiles">
                    <div className="vtile" />
                    <div className="vtile" />
                    <div className="vtile" />
                  </div>
                </div>
                <div className="visual-card-foot">
                  <span className="vchip" />
                  <span className="vchip wide" />
                  <span className="vchip accent" />
                </div>
              </div>
              <div className="visual-glow" />
            </div>
          </section>

          <section className="join-panel">
            <div className="panel-card">
              <div className="panel-head">
                <h2 className="panel-title">Entrar em uma sala</h2>
                <p className="panel-sub">Escolha a sala e entre com seu nome.</p>
              </div>
              <form onSubmit={handleJoin}>
                <div className="rooms-grid">
                  {ROOMS.map((room) => {
                    const Icon = room.icon;
                    const active = selectedRoom.id === room.id;
                    return (
                      <button
                        type="button"
                        key={room.id}
                        className={`room-card ${active ? 'selected' : ''}`}
                        onClick={() => { setSelectedRoom(room); setError(''); }}
                        aria-pressed={active}
                      >
                        <div className="room-card-icon"><Icon fontSize="inherit" /></div>
                        <div className="room-card-body">
                          <div className="room-card-name">{room.name}</div>
                          <div className="room-card-desc">{room.description}</div>
                        </div>
                        <div className="room-card-check" aria-hidden="true"><span /></div>
                      </button>
                    );
                  })}
                </div>

                <label className="field-label" htmlFor="displayName">Seu nome na reunião</label>
                <div className="field-wrap">
                  <span className="field-icon"><PersonOutlineRounded fontSize="inherit" /></span>
                  <input id="displayName" className="field-input" value={displayName}
                    onChange={(e) => { setDisplayName(e.target.value); setError(''); }}
                    placeholder="Como você quer aparecer" autoComplete="name" required />
                </div>

                {error && <p className="form-error" role="alert">{error}</p>}

                <button className="btn-primary btn-join" type="submit" disabled={joining}>
                  {joining ? 'Conectando...' : 'Entrar na reunião'} <ArrowForwardRounded fontSize="inherit" />
                </button>
                <p className="join-hint">Sala selecionada: <strong>{selectedRoom.name}</strong></p>
              </form>
            </div>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <span>Unifique Telecomunicações</span>
        <span className="footer-sep" />
        <span>Datacenter</span>
        <span className="footer-sep" />
        <a className="footer-link" href="https://unifique.com.br" target="_blank" rel="noopener noreferrer">unifique.com.br</a>
      </footer>
    </div>
  );
}

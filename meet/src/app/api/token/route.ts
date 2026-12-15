import { NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';
import { getSession } from '@/lib/auth';

const ALLOWED_ROOMS = new Set(['privado', 'analistas', 'war-room', 'suporte', 'reuniao-geral']);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await request.json() as { room_name?: string; participant_name?: string };
    const roomName = (body.room_name || '').trim();
    const participantName = (body.participant_name || session.user || 'Usuário').trim().slice(0, 64);

    if (!ALLOWED_ROOMS.has(roomName)) {
      return NextResponse.json({ error: 'Sala inválida.' }, { status: 400 });
    }
    if (!participantName) {
      return NextResponse.json({ error: 'Nome inválido.' }, { status: 400 });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    if (!apiKey || !apiSecret) {
      return NextResponse.json({ error: 'Servidor não configurado.' }, { status: 500 });
    }

    const at = new AccessToken(apiKey, apiSecret, {
      identity: `${session.user}-${Date.now()}`,
      name: participantName,
      ttl: '2h',
    });
    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();
    const serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || 'wss://meet.unifique.cloud';
    return NextResponse.json({ participant_token: token, server_url: serverUrl });
  } catch (e) {
    console.error('token error', e);
    return NextResponse.json({ error: 'Erro ao gerar acesso.' }, { status: 500 });
  }
}

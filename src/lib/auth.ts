import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'unifique_meet_session';

function getSecret(): string {
  return process.env.MEET_SESSION_SECRET || 'change-me';
}

function sign(value: string): string {
  const sig = createHmac('sha256', getSecret()).update(value).digest('hex');
  return `${value}.${sig}`;
}

function verify(signed: string): string | null {
  const idx = signed.lastIndexOf('.');
  if (idx < 0) return null;
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = createHmac('sha256', getSecret()).update(value).digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  return value;
}

export type Session = { user: string; role: string; at: number };

export function createSessionToken(user: string, role: string): string {
  const payload = Buffer.from(JSON.stringify({ user, role, at: Date.now() })).toString('base64url');
  return sign(payload);
}

export function readSessionToken(token: string | undefined): Session | null {
  if (!token) return null;
  const payload = verify(token);
  if (!payload) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session;
    if (!data.user || !data.role) return null;
    // 7 days expiry
    if (Date.now() - data.at > 7 * 24 * 60 * 60 * 1000) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return readSessionToken(token);
}

export function getAdminUser() {
  return {
    username: process.env.MEET_ADMIN_USER || 'admin@unifique.cloud',
    password: process.env.MEET_ADMIN_PASSWORD || 'unifique123',
    name: process.env.MEET_ADMIN_NAME || 'Administrador',
  };
}

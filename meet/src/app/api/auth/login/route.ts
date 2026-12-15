import { NextResponse } from 'next/server';
import { createSessionToken, SESSION_COOKIE } from '@/lib/auth';
import { getMeetUser, verifyUserPassword } from '@/lib/users';

/**
 * Aceita somente contas @unifique.cloud.
 * Também converte o formato UNIFIQUE\usuario para usuario@unifique.cloud.
 */
function normalizeUnifiqueUser(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const domainPrefix = /^unifique\\/i;
  if (domainPrefix.test(value)) {
    const localPart = value.replace(domainPrefix, '').trim();
    if (!localPart || localPart.includes('@')) return null;
    return `${localPart.toLowerCase()}@unifique.cloud`;
  }

  const at = value.lastIndexOf('@');
  if (at <= 0) return null;
  const localPart = value.slice(0, at).trim().toLowerCase();
  const domain = value.slice(at + 1).trim().toLowerCase();
  if (!localPart || domain !== 'unifique.cloud') return null;
  return `${localPart}@unifique.cloud`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { username?: string; password?: string };
    const username = normalizeUnifiqueUser(body.username || '');
    const password = body.password || '';

    if (!username) {
      return NextResponse.json(
        { error: 'Somente usuários @unifique.cloud podem entrar.' },
        { status: 403 },
      );
    }

    const user = getMeetUser(username);
    if (!user || !verifyUserPassword(user, password)) {
      return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 });
    }

    const token = createSessionToken(username, user.role);
    const res = NextResponse.json({ ok: true, user: user.name, role: user.role });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }
}

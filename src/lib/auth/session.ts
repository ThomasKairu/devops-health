import 'server-only';
import { cookies } from 'next/headers';
import { nanoid } from 'nanoid';
import { UnauthorizedError } from '@/lib/errors';
import { getRedis } from '@/lib/redis/client';
import { sessionKey } from '@/lib/redis/keys';

export interface SessionData {
  userId: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
}

export const sessionCookieName = () => process.env.SESSION_COOKIE_NAME ?? 'ops_session';
export const sessionTtlSeconds = () => Number(process.env.SESSION_TTL_SECONDS ?? 60 * 60 * 24 * 7);

export async function createSession(data: SessionData): Promise<string> {
  const sessionId = nanoid(48);
  await getRedis().set(sessionKey(sessionId), JSON.stringify(data), 'EX', sessionTtlSeconds());
  return sessionId;
}

export async function readSession(sessionId: string | undefined): Promise<SessionData | null> {
  if (!sessionId) return null;
  const raw = await getRedis().get(sessionKey(sessionId));
  if (!raw) return null;
  await getRedis().expire(sessionKey(sessionId), sessionTtlSeconds());
  return JSON.parse(raw) as SessionData;
}

export async function destroySession(sessionId: string | undefined): Promise<void> {
  if (sessionId) {
    await getRedis().del(sessionKey(sessionId));
  }
}

export async function getSessionFromCookies(): Promise<{ sessionId: string; data: SessionData } | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(sessionCookieName())?.value;
  const data = await readSession(sessionId);
  return sessionId && data ? { sessionId, data } : null;
}

export async function requireSession(): Promise<{ sessionId: string; data: SessionData }> {
  const session = await getSessionFromCookies();
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function setSessionCookie(sessionId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName(), sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: sessionTtlSeconds()
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0
  });
}

import 'server-only';
import { ConflictError, UnauthorizedError } from '@/lib/errors';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createSession, type SessionData } from '@/lib/auth/session';
import { createUser, findUserByEmail } from '@/lib/repositories/users';
import type { User } from '@/types/domain';

function toSessionData(user: User): SessionData {
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt
  };
}

export async function signup(input: { name: string; email: string; password: string }): Promise<{ user: User; sessionId: string }> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new ConflictError('Email is already registered', { email: input.email });
  }
  const passwordHash = await hashPassword(input.password);
  const user = await createUser({ name: input.name, email: input.email, passwordHash });
  const sessionId = await createSession(toSessionData(user));
  return { user, sessionId };
}

export async function login(input: { email: string; password: string }): Promise<{ user: User; sessionId: string }> {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new UnauthorizedError('Invalid email or password');
  }
  const { passwordHash: _passwordHash, ...publicUser } = user;
  const sessionId = await createSession(toSessionData(publicUser));
  return { user: publicUser, sessionId };
}

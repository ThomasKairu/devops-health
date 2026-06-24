import 'server-only';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import type { User } from '@/types/domain';

export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data } = await requireSession();
    return {
      id: data.userId,
      name: data.name,
      email: data.email,
      role: data.role as User['role'],
      createdAt: data.createdAt
    };
  } catch {
    return null;
  }
}

export async function requireCurrentUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

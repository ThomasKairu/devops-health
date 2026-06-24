import { requireSession } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const { data } = await requireSession();
    return ok({ user: { id: data.userId, email: data.email, name: data.name, role: data.role, createdAt: data.createdAt } });
  } catch (error) {
    return fail(error);
  }
}

import { NextRequest } from 'next/server';
import { setSessionCookie } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';
import { login } from '@/lib/services/auth-service';
import { loginSchema } from '@/lib/validation/schemas';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const payload = loginSchema.parse(await request.json());
    const result = await login(payload);
    await setSessionCookie(result.sessionId);
    return ok({ user: result.user });
  } catch (error) {
    return fail(error);
  }
}

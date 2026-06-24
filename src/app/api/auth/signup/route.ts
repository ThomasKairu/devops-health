import { NextRequest } from 'next/server';
import { setSessionCookie } from '@/lib/auth/session';
import { fail, created } from '@/lib/http';
import { signup } from '@/lib/services/auth-service';
import { signupSchema } from '@/lib/validation/schemas';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const payload = signupSchema.parse(await request.json());
    const result = await signup(payload);
    await setSessionCookie(result.sessionId);
    return created({ user: result.user });
  } catch (error) {
    return fail(error);
  }
}

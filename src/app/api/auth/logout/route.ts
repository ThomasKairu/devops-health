import { clearSessionCookie, destroySession, getSessionFromCookies } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const session = await getSessionFromCookies();
    await destroySession(session?.sessionId);
    await clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (error) {
    return fail(error);
  }
}

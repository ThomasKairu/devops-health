import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { created, fail, ok } from '@/lib/http';
import { createUserServer, listUserServers } from '@/lib/services/server-service';
import { serverCreateSchema } from '@/lib/validation/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data } = await requireSession();
    return ok(await listUserServers(data.userId));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { data } = await requireSession();
    const payload = serverCreateSchema.parse(await request.json());
    const server = await createUserServer(data.userId, data.userId, payload);
    return created(server);
  } catch (error) {
    return fail(error);
  }
}

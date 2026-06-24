import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';
import { getServer } from '@/lib/repositories/servers';
import { deleteUserServer, updateUserServer } from '@/lib/services/server-service';
import { serverUpdateSchema } from '@/lib/validation/schemas';

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { data } = await requireSession();
    const { id } = await context.params;
    return ok(await getServer(data.userId, id));
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { data } = await requireSession();
    const { id } = await context.params;
    const payload = serverUpdateSchema.parse(await request.json());
    return ok(await updateUserServer(data.userId, data.userId, id, payload));
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { data } = await requireSession();
    const { id } = await context.params;
    await deleteUserServer(data.userId, data.userId, id);
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}

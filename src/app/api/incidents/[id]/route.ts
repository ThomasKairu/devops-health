import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';
import { updateUserIncident } from '@/lib/services/incident-service';
import { incidentUpdateSchema } from '@/lib/validation/schemas';

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { data } = await requireSession();
    const { id } = await context.params;
    const payload = incidentUpdateSchema.parse(await request.json());
    return ok(await updateUserIncident(data.userId, data.userId, id, payload));
  } catch (error) {
    return fail(error);
  }
}

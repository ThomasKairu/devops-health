import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { created, fail, ok } from '@/lib/http';
import { createUserIncident, listUserIncidents } from '@/lib/services/incident-service';
import { incidentCreateSchema } from '@/lib/validation/schemas';
import type { IncidentStatus } from '@/types/domain';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { data } = await requireSession();
    const status = request.nextUrl.searchParams.get('status') as IncidentStatus | null;
    return ok(await listUserIncidents(data.userId, status ?? undefined));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { data } = await requireSession();
    const payload = incidentCreateSchema.parse(await request.json());
    const incident = await createUserIncident(data.userId, data.userId, payload);
    return created(incident);
  } catch (error) {
    return fail(error);
  }
}

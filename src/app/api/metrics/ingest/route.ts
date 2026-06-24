import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { fail, created } from '@/lib/http';
import { ingestMetric } from '@/lib/services/metrics-service';
import { metricIngestSchema } from '@/lib/validation/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { data } = await requireSession();
    const payload = metricIngestSchema.parse(await request.json());
    const result = await ingestMetric(data.userId, payload);
    return created(result);
  } catch (error) {
    return fail(error);
  }
}

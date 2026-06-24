import { requireSession } from '@/lib/auth/session';
import { fail, ok } from '@/lib/http';
import { getDashboardData } from '@/lib/services/dashboard-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data } = await requireSession();
    const dashboard = await getDashboardData(data.userId);
    return ok(dashboard);
  } catch (error) {
    return fail(error);
  }
}

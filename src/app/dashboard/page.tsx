import { AppShell } from '@/components/app-shell';
import { RealtimeDashboard } from '@/components/realtime-dashboard';
import { requireCurrentUser } from '@/lib/auth/current-user';
import { getDashboardData } from '@/lib/services/dashboard-service';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await requireCurrentUser();
  const data = await getDashboardData(user.id);
  return (
    <AppShell user={user} title="Real-Time Server Health">
      <RealtimeDashboard initialData={data} />
    </AppShell>
  );
}

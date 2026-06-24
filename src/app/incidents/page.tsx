import { AppShell } from '@/components/app-shell';
import { IncidentsBoard } from '@/components/incidents-board';
import { requireCurrentUser } from '@/lib/auth/current-user';
import { listUserIncidents } from '@/lib/services/incident-service';
import { listUserServers } from '@/lib/services/server-service';

export const dynamic = 'force-dynamic';

export default async function IncidentsPage() {
  const user = await requireCurrentUser();
  const [incidents, servers] = await Promise.all([listUserIncidents(user.id), listUserServers(user.id)]);
  return (
    <AppShell user={user} title="Incident Workflow Pipeline">
      <IncidentsBoard initialIncidents={incidents} servers={servers} />
    </AppShell>
  );
}

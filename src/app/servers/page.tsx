import { AppShell } from '@/components/app-shell';
import { ServersManager } from '@/components/servers-manager';
import { requireCurrentUser } from '@/lib/auth/current-user';
import { listUserServers } from '@/lib/services/server-service';

export const dynamic = 'force-dynamic';

export default async function ServersPage() {
  const user = await requireCurrentUser();
  const servers = await listUserServers(user.id);
  return (
    <AppShell user={user} title="Server Inventory CRUD">
      <ServersManager initialServers={servers} />
    </AppShell>
  );
}

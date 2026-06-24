import 'server-only';
import { getRedis } from '@/lib/redis/client';
import { userEventsChannel } from '@/lib/redis/keys';

export type RealtimeEvent =
  | { type: 'metric_update'; serverId: string; status: string; healthScore: number; at: string }
  | { type: 'incident_update'; incidentId: string; serverId: string; severity: string; status: string; at: string }
  | { type: 'server_update'; serverId: string; action: 'created' | 'updated' | 'deleted'; at: string };

export async function publishUserEvent(userId: string, event: RealtimeEvent): Promise<void> {
  await getRedis().publish(userEventsChannel(userId), JSON.stringify(event));
}

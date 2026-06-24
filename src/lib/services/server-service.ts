import 'server-only';
import { invalidateDashboardCache } from '@/lib/redis/cache';
import { publishUserEvent } from '@/lib/redis/events';
import { writeAuditEvent } from '@/lib/repositories/audit-events';
import {
  createServer,
  deleteServer,
  getServer,
  listServers,
  type ServerCreateInput,
  updateServer
} from '@/lib/repositories/servers';
import type { ServerRecord } from '@/types/domain';

export async function listUserServers(ownerId: string): Promise<ServerRecord[]> {
  return listServers(ownerId);
}

export async function createUserServer(ownerId: string, actorId: string, input: ServerCreateInput): Promise<ServerRecord> {
  const server = await createServer(ownerId, input);
  await writeAuditEvent({ ownerId, actorId, entityType: 'server', entityId: server.id, action: 'server.created', metadata: { ...input } });
  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, { type: 'server_update', serverId: server.id, action: 'created', at: new Date().toISOString() });
  return server;
}

export async function updateUserServer(ownerId: string, actorId: string, serverId: string, input: Partial<ServerCreateInput>): Promise<ServerRecord> {
  const server = await updateServer(ownerId, serverId, input);
  await writeAuditEvent({ ownerId, actorId, entityType: 'server', entityId: server.id, action: 'server.updated', metadata: { ...input } });
  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, { type: 'server_update', serverId: server.id, action: 'updated', at: new Date().toISOString() });
  return server;
}

export async function deleteUserServer(ownerId: string, actorId: string, serverId: string): Promise<void> {
  await getServer(ownerId, serverId);
  await deleteServer(ownerId, serverId);
  await writeAuditEvent({ ownerId, actorId, entityType: 'server', entityId: serverId, action: 'server.deleted' });
  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, { type: 'server_update', serverId, action: 'deleted', at: new Date().toISOString() });
}

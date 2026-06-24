import 'server-only';
import { query } from '@/lib/db/client';
import { mapServer } from '@/lib/db/rows';
import { NotFoundError } from '@/lib/errors';
import type { Environment, ServerRecord, ServiceTier } from '@/types/domain';

export interface ServerCreateInput {
  name: string;
  hostname: string;
  region: string;
  environment: Environment;
  serviceTier: ServiceTier;
  checkIntervalSeconds: number;
}

export async function listServers(ownerId: string): Promise<ServerRecord[]> {
  const rows = await query(
    `SELECT * FROM servers
     WHERE owner_id = $1
     ORDER BY
       CASE status WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'unknown' THEN 3 ELSE 4 END,
       updated_at DESC`,
    [ownerId]
  );
  return rows.map(mapServer);
}

export async function getServer(ownerId: string, serverId: string): Promise<ServerRecord> {
  const rows = await query('SELECT * FROM servers WHERE owner_id = $1 AND id = $2 LIMIT 1', [ownerId, serverId]);
  if (!rows[0]) throw new NotFoundError('Server not found');
  return mapServer(rows[0]);
}

export async function createServer(ownerId: string, input: ServerCreateInput): Promise<ServerRecord> {
  const rows = await query(
    `INSERT INTO servers (owner_id, name, hostname, region, environment, service_tier, check_interval_seconds)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [ownerId, input.name, input.hostname, input.region, input.environment, input.serviceTier, input.checkIntervalSeconds]
  );
  return mapServer(rows[0]);
}

export async function updateServer(ownerId: string, serverId: string, input: Partial<ServerCreateInput>): Promise<ServerRecord> {
  const existing = await getServer(ownerId, serverId);
  const next = { ...existing, ...input };
  const rows = await query(
    `UPDATE servers
     SET name = $3,
         hostname = $4,
         region = $5,
         environment = $6,
         service_tier = $7,
         check_interval_seconds = $8,
         updated_at = now()
     WHERE owner_id = $1 AND id = $2
     RETURNING *`,
    [ownerId, serverId, next.name, next.hostname, next.region, next.environment, next.serviceTier, next.checkIntervalSeconds]
  );
  if (!rows[0]) throw new NotFoundError('Server not found');
  return mapServer(rows[0]);
}

export async function deleteServer(ownerId: string, serverId: string): Promise<void> {
  const rows = await query('DELETE FROM servers WHERE owner_id = $1 AND id = $2 RETURNING id', [ownerId, serverId]);
  if (!rows[0]) throw new NotFoundError('Server not found');
}

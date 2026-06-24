import 'server-only';
import { query } from '@/lib/db/client';
import { mapIncident } from '@/lib/db/rows';
import { NotFoundError } from '@/lib/errors';
import type { IncidentRecord, IncidentSeverity, IncidentStatus } from '@/types/domain';

export async function listIncidents(ownerId: string, status?: IncidentStatus): Promise<IncidentRecord[]> {
  const rows = await query(
    `SELECT incidents.*, servers.name AS server_name
     FROM incidents
     JOIN servers ON servers.id = incidents.server_id
     WHERE incidents.owner_id = $1 AND ($2::text IS NULL OR incidents.status = $2)
     ORDER BY
       CASE incidents.severity WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 ELSE 3 END,
       incidents.opened_at DESC`,
    [ownerId, status ?? null]
  );
  return rows.map(mapIncident);
}

export async function createManualIncident(input: {
  ownerId: string;
  serverId: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
}): Promise<IncidentRecord> {
  const rows = await query(
    `INSERT INTO incidents (owner_id, server_id, title, description, severity, source)
     VALUES ($1, $2, $3, $4, $5, 'manual')
     RETURNING *`,
    [input.ownerId, input.serverId, input.title, input.description, input.severity]
  );
  return mapIncident(rows[0]);
}

export async function updateIncident(
  ownerId: string,
  incidentId: string,
  patch: Partial<{ title: string; description: string; severity: IncidentSeverity; status: IncidentStatus; rootCause: string | null }>
): Promise<IncidentRecord> {
  const currentRows = await query('SELECT * FROM incidents WHERE owner_id = $1 AND id = $2 LIMIT 1', [ownerId, incidentId]);
  if (!currentRows[0]) throw new NotFoundError('Incident not found');
  const current = mapIncident(currentRows[0]);
  const nextStatus = patch.status ?? current.status;
  const acknowledgedAt = nextStatus === 'acknowledged' && !current.acknowledgedAt ? 'now()' : 'acknowledged_at';
  const resolvedAt = nextStatus === 'resolved' && !current.resolvedAt ? 'now()' : nextStatus !== 'resolved' ? 'NULL' : 'resolved_at';

  const rows = await query(
    `UPDATE incidents
     SET title = $3,
         description = $4,
         severity = $5,
         status = $6,
         root_cause = $7,
         acknowledged_at = ${acknowledgedAt},
         resolved_at = ${resolvedAt},
         updated_at = now()
     WHERE owner_id = $1 AND id = $2
     RETURNING *`,
    [
      ownerId,
      incidentId,
      patch.title ?? current.title,
      patch.description ?? current.description,
      patch.severity ?? current.severity,
      nextStatus,
      patch.rootCause === undefined ? current.rootCause : patch.rootCause
    ]
  );
  return mapIncident(rows[0]);
}

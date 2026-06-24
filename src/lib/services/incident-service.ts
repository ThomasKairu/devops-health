import 'server-only';
import { invalidateDashboardCache } from '@/lib/redis/cache';
import { publishUserEvent } from '@/lib/redis/events';
import { createManualIncident, listIncidents, updateIncident } from '@/lib/repositories/incidents';
import { getServer } from '@/lib/repositories/servers';
import { writeAuditEvent } from '@/lib/repositories/audit-events';
import type { IncidentRecord, IncidentSeverity, IncidentStatus } from '@/types/domain';

export async function listUserIncidents(ownerId: string, status?: IncidentStatus): Promise<IncidentRecord[]> {
  return listIncidents(ownerId, status);
}

export async function createUserIncident(
  ownerId: string,
  actorId: string,
  input: { serverId: string; title: string; description: string; severity: IncidentSeverity }
): Promise<IncidentRecord> {
  await getServer(ownerId, input.serverId);
  const incident = await createManualIncident({ ownerId, ...input });
  await writeAuditEvent({ ownerId, actorId, entityType: 'incident', entityId: incident.id, action: 'incident.created', metadata: input });
  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, {
    type: 'incident_update',
    incidentId: incident.id,
    serverId: incident.serverId,
    severity: incident.severity,
    status: incident.status,
    at: new Date().toISOString()
  });
  return incident;
}

export async function updateUserIncident(
  ownerId: string,
  actorId: string,
  incidentId: string,
  input: Partial<{ title: string; description: string; severity: IncidentSeverity; status: IncidentStatus; rootCause: string | null }>
): Promise<IncidentRecord> {
  const incident = await updateIncident(ownerId, incidentId, input);
  await writeAuditEvent({ ownerId, actorId, entityType: 'incident', entityId: incident.id, action: 'incident.updated', metadata: input });
  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, {
    type: 'incident_update',
    incidentId: incident.id,
    serverId: incident.serverId,
    severity: incident.severity,
    status: incident.status,
    at: new Date().toISOString()
  });
  return incident;
}

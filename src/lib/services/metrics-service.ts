import 'server-only';
import type pg from 'pg';
import { transaction } from '@/lib/db/client';
import { mapIncident, mapServer } from '@/lib/db/rows';
import { NotFoundError } from '@/lib/errors';
import { invalidateDashboardCache } from '@/lib/redis/cache';
import { publishUserEvent } from '@/lib/redis/events';
import {
  buildIncidentDescription,
  buildIncidentTitle,
  classifyServerHealth,
  shouldAutoOpenIncident
} from '@/lib/services/incident-engine';
import type { IncidentRecord, MetricSampleInput, ServerRecord } from '@/types/domain';

export interface MetricIngestResult {
  server: ServerRecord;
  incident: IncidentRecord | null;
}

async function upsertAutomatedIncident(
  client: pg.PoolClient,
  input: {
    ownerId: string;
    serverId: string;
    serverName: string;
    severity: 'warning' | 'critical';
    title: string;
    description: string;
  }
): Promise<IncidentRecord> {
  const existing = await client.query(
    `SELECT * FROM incidents
     WHERE owner_id = $1 AND server_id = $2 AND source = 'metric-threshold' AND status IN ('open', 'acknowledged')
     ORDER BY opened_at DESC
     LIMIT 1`,
    [input.ownerId, input.serverId]
  );

  if (existing.rows[0]) {
    const updated = await client.query(
      `UPDATE incidents
       SET severity = $3,
           title = $4,
           description = $5,
           status = CASE WHEN status = 'resolved' THEN 'open' ELSE status END,
           updated_at = now()
       WHERE id = $1 AND owner_id = $2
       RETURNING *`,
      [existing.rows[0].id, input.ownerId, input.severity, input.title, input.description]
    );
    return mapIncident({ ...updated.rows[0], server_name: input.serverName });
  }

  const inserted = await client.query(
    `INSERT INTO incidents (owner_id, server_id, title, description, severity, source)
     VALUES ($1, $2, $3, $4, $5, 'metric-threshold')
     RETURNING *`,
    [input.ownerId, input.serverId, input.title, input.description, input.severity]
  );
  return mapIncident({ ...inserted.rows[0], server_name: input.serverName });
}

async function resolveAutomatedIncidentIfRecovered(client: pg.PoolClient, ownerId: string, serverId: string): Promise<IncidentRecord | null> {
  const resolved = await client.query(
    `UPDATE incidents
     SET status = 'resolved',
         root_cause = COALESCE(root_cause, 'Automatically resolved after health signals recovered'),
         resolved_at = now(),
         updated_at = now()
     WHERE owner_id = $1 AND server_id = $2 AND source = 'metric-threshold' AND status IN ('open', 'acknowledged')
     RETURNING *`,
    [ownerId, serverId]
  );
  return resolved.rows[0] ? mapIncident(resolved.rows[0]) : null;
}

export async function ingestMetric(ownerId: string, input: MetricSampleInput): Promise<MetricIngestResult> {
  const result = await transaction<MetricIngestResult>(async (client) => {
    const serverResult = await client.query('SELECT * FROM servers WHERE owner_id = $1 AND id = $2 FOR UPDATE', [ownerId, input.serverId]);
    if (!serverResult.rows[0]) throw new NotFoundError('Server not found');
    const currentServer = mapServer(serverResult.rows[0]);

    const classification = classifyServerHealth({
      cpuPercent: input.cpuPercent,
      memoryPercent: input.memoryPercent,
      diskPercent: input.diskPercent,
      latencyMs: input.latencyMs,
      serviceTier: currentServer.serviceTier
    });

    await client.query(
      `INSERT INTO metric_samples
       (owner_id, server_id, cpu_percent, memory_percent, disk_percent, latency_ms, network_rx_kbps, network_tx_kbps, uptime_seconds, sampled_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::timestamptz, now()))`,
      [
        ownerId,
        input.serverId,
        input.cpuPercent,
        input.memoryPercent,
        input.diskPercent,
        input.latencyMs,
        input.networkRxKbps,
        input.networkTxKbps,
        input.uptimeSeconds,
        input.sampledAt ?? null
      ]
    );

    const updatedServer = await client.query(
      `UPDATE servers
       SET status = $3,
           health_score = $4,
           cpu_percent = $5,
           memory_percent = $6,
           disk_percent = $7,
           latency_ms = $8,
           uptime_seconds = $9,
           last_seen_at = COALESCE($10::timestamptz, now()),
           updated_at = now()
       WHERE owner_id = $1 AND id = $2
       RETURNING *`,
      [
        ownerId,
        input.serverId,
        classification.status,
        classification.healthScore,
        input.cpuPercent,
        input.memoryPercent,
        input.diskPercent,
        input.latencyMs,
        input.uptimeSeconds,
        input.sampledAt ?? null
      ]
    );

    let incident: IncidentRecord | null = null;
    if (shouldAutoOpenIncident(classification) && classification.severity) {
      incident = await upsertAutomatedIncident(client, {
        ownerId,
        serverId: input.serverId,
        serverName: currentServer.name,
        severity: classification.severity === 'critical' ? 'critical' : 'warning',
        title: buildIncidentTitle(currentServer.name, classification),
        description: buildIncidentDescription(classification)
      });
    } else {
      incident = await resolveAutomatedIncidentIfRecovered(client, ownerId, input.serverId);
    }

    await client.query(
      `INSERT INTO audit_events (owner_id, actor_id, entity_type, entity_id, action, metadata)
       VALUES ($1, NULL, 'server', $2, 'metric.ingested', $3::jsonb)`,
      [ownerId, input.serverId, JSON.stringify({ status: classification.status, healthScore: classification.healthScore })]
    );

    return { server: mapServer(updatedServer.rows[0]), incident };
  });

  await invalidateDashboardCache(ownerId);
  await publishUserEvent(ownerId, {
    type: 'metric_update',
    serverId: result.server.id,
    status: result.server.status,
    healthScore: result.server.healthScore,
    at: new Date().toISOString()
  });
  if (result.incident) {
    await publishUserEvent(ownerId, {
      type: 'incident_update',
      incidentId: result.incident.id,
      serverId: result.incident.serverId,
      severity: result.incident.severity,
      status: result.incident.status,
      at: new Date().toISOString()
    });
  }
  return result;
}

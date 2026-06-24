import type { IncidentRecord, ServerRecord, User } from '@/types/domain';

export function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role as User['role'],
    createdAt: new Date(row.created_at as string | Date).toISOString()
  };
}

export function mapServer(row: Record<string, unknown>): ServerRecord {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name),
    hostname: String(row.hostname),
    region: String(row.region),
    environment: row.environment as ServerRecord['environment'],
    serviceTier: row.service_tier as ServerRecord['serviceTier'],
    checkIntervalSeconds: Number(row.check_interval_seconds),
    status: row.status as ServerRecord['status'],
    healthScore: Number(row.health_score),
    cpuPercent: Number(row.cpu_percent),
    memoryPercent: Number(row.memory_percent),
    diskPercent: Number(row.disk_percent),
    latencyMs: Number(row.latency_ms),
    uptimeSeconds: Number(row.uptime_seconds),
    lastSeenAt: row.last_seen_at ? new Date(row.last_seen_at as string | Date).toISOString() : null,
    createdAt: new Date(row.created_at as string | Date).toISOString(),
    updatedAt: new Date(row.updated_at as string | Date).toISOString()
  };
}

export function mapIncident(row: Record<string, unknown>): IncidentRecord {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    serverId: String(row.server_id),
    serverName: row.server_name ? String(row.server_name) : undefined,
    title: String(row.title),
    description: String(row.description),
    severity: row.severity as IncidentRecord['severity'],
    status: row.status as IncidentRecord['status'],
    source: row.source as IncidentRecord['source'],
    rootCause: row.root_cause ? String(row.root_cause) : null,
    openedAt: new Date(row.opened_at as string | Date).toISOString(),
    acknowledgedAt: row.acknowledged_at ? new Date(row.acknowledged_at as string | Date).toISOString() : null,
    resolvedAt: row.resolved_at ? new Date(row.resolved_at as string | Date).toISOString() : null,
    updatedAt: new Date(row.updated_at as string | Date).toISOString()
  };
}

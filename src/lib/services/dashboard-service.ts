import 'server-only';
import { query } from '@/lib/db/client';
import { dashboardKey } from '@/lib/redis/keys';
import { getJsonCache, setJsonCache } from '@/lib/redis/cache';
import { listIncidents } from '@/lib/repositories/incidents';
import { listServers } from '@/lib/repositories/servers';
import { calculateSlaRiskPercent } from '@/lib/services/analytics';
import type { DashboardData, DashboardSummary, TrendPoint } from '@/types/domain';

const DASHBOARD_TTL_SECONDS = 20;

interface ServerSummaryRow {
  total_servers: string;
  healthy_servers: string;
  warning_servers: string;
  critical_servers: string;
  unknown_servers: string;
  average_health_score: string | null;
  average_latency_ms: string | null;
}

interface IncidentSummaryRow {
  open_incidents: string;
  acknowledged_incidents: string;
  resolved_incidents: string;
  critical_incidents: string;
  mtta_minutes: string | null;
  mttr_minutes: string | null;
}

interface TrendRow {
  label: string;
  avg_cpu: string | null;
  avg_memory: string | null;
  avg_latency: string | null;
  bucket: Date;
}

export async function getDashboardData(ownerId: string): Promise<DashboardData> {
  const cacheKey = dashboardKey(ownerId);
  const cached = await getJsonCache<DashboardData>(cacheKey);
  if (cached) return cached;

  const [serverSummaryRows, incidentSummaryRows, servers, incidents, trendRows] = await Promise.all([
    query<ServerSummaryRow>(
      `SELECT
        count(*)::text AS total_servers,
        count(*) FILTER (WHERE status = 'healthy')::text AS healthy_servers,
        count(*) FILTER (WHERE status = 'warning')::text AS warning_servers,
        count(*) FILTER (WHERE status = 'critical')::text AS critical_servers,
        count(*) FILTER (WHERE status = 'unknown')::text AS unknown_servers,
        round(coalesce(avg(health_score), 0))::text AS average_health_score,
        round(coalesce(avg(latency_ms), 0))::text AS average_latency_ms
       FROM servers
       WHERE owner_id = $1`,
      [ownerId]
    ),
    query<IncidentSummaryRow>(
      `SELECT
        count(*) FILTER (WHERE status = 'open')::text AS open_incidents,
        count(*) FILTER (WHERE status = 'acknowledged')::text AS acknowledged_incidents,
        count(*) FILTER (WHERE status = 'resolved')::text AS resolved_incidents,
        count(*) FILTER (WHERE severity = 'critical' AND status <> 'resolved')::text AS critical_incidents,
        round(coalesce(avg(extract(epoch from (acknowledged_at - opened_at)) / 60) FILTER (WHERE acknowledged_at IS NOT NULL), 0))::text AS mtta_minutes,
        round(coalesce(avg(extract(epoch from (resolved_at - opened_at)) / 60) FILTER (WHERE resolved_at IS NOT NULL), 0))::text AS mttr_minutes
       FROM incidents
       WHERE owner_id = $1`,
      [ownerId]
    ),
    listServers(ownerId),
    listIncidents(ownerId),
    query<TrendRow>(
      `SELECT
        date_trunc('minute', sampled_at) AS bucket,
        to_char(date_trunc('minute', sampled_at), 'HH24:MI') AS label,
        round(avg(cpu_percent))::text AS avg_cpu,
        round(avg(memory_percent))::text AS avg_memory,
        round(avg(latency_ms))::text AS avg_latency
       FROM metric_samples
       WHERE owner_id = $1 AND sampled_at >= now() - interval '2 hours'
       GROUP BY date_trunc('minute', sampled_at)
       ORDER BY bucket DESC
       LIMIT 12`,
      [ownerId]
    )
  ]);

  const serverSummary = serverSummaryRows[0];
  const incidentSummary = incidentSummaryRows[0];
  const summary: DashboardSummary = {
    totalServers: Number(serverSummary.total_servers),
    healthyServers: Number(serverSummary.healthy_servers),
    warningServers: Number(serverSummary.warning_servers),
    criticalServers: Number(serverSummary.critical_servers),
    unknownServers: Number(serverSummary.unknown_servers),
    openIncidents: Number(incidentSummary.open_incidents),
    acknowledgedIncidents: Number(incidentSummary.acknowledged_incidents),
    resolvedIncidents: Number(incidentSummary.resolved_incidents),
    criticalIncidents: Number(incidentSummary.critical_incidents),
    averageHealthScore: Number(serverSummary.average_health_score ?? 0),
    averageLatencyMs: Number(serverSummary.average_latency_ms ?? 0),
    slaRiskPercent: calculateSlaRiskPercent({
      totalServers: Number(serverSummary.total_servers),
      criticalServers: Number(serverSummary.critical_servers),
      warningServers: Number(serverSummary.warning_servers),
      openIncidents: Number(incidentSummary.open_incidents),
      criticalIncidents: Number(incidentSummary.critical_incidents)
    }),
    meanTimeToAcknowledgeMinutes: Number(incidentSummary.mtta_minutes ?? 0),
    meanTimeToResolveMinutes: Number(incidentSummary.mttr_minutes ?? 0)
  };

  const trends: TrendPoint[] = trendRows
    .reverse()
    .map((row) => ({ label: row.label, avgCpu: Number(row.avg_cpu ?? 0), avgMemory: Number(row.avg_memory ?? 0), avgLatency: Number(row.avg_latency ?? 0) }));

  const data = { summary, servers, incidents, trends };
  await setJsonCache(cacheKey, data, DASHBOARD_TTL_SECONDS);
  return data;
}

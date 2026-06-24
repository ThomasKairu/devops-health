import type { DashboardSummary, IncidentRecord, ServerRecord } from '@/types/domain';

export function calculateSlaRiskPercent(input: {
  totalServers: number;
  criticalServers: number;
  warningServers: number;
  openIncidents: number;
  criticalIncidents: number;
}): number {
  if (input.totalServers === 0) return 0;
  const serverRisk = (input.criticalServers * 1 + input.warningServers * 0.5) / input.totalServers;
  const incidentRisk = Math.min(1, (input.openIncidents + input.criticalIncidents * 1.5) / Math.max(input.totalServers, 1));
  return Math.min(100, Math.round((serverRisk * 0.65 + incidentRisk * 0.35) * 100));
}

export function summarizeInMemory(servers: ServerRecord[], incidents: IncidentRecord[]): DashboardSummary {
  const totalServers = servers.length;
  const healthyServers = servers.filter((server) => server.status === 'healthy').length;
  const warningServers = servers.filter((server) => server.status === 'warning').length;
  const criticalServers = servers.filter((server) => server.status === 'critical').length;
  const unknownServers = servers.filter((server) => server.status === 'unknown').length;
  const openIncidents = incidents.filter((incident) => incident.status === 'open').length;
  const acknowledgedIncidents = incidents.filter((incident) => incident.status === 'acknowledged').length;
  const resolvedIncidents = incidents.filter((incident) => incident.status === 'resolved').length;
  const criticalIncidents = incidents.filter((incident) => incident.severity === 'critical' && incident.status !== 'resolved').length;
  const averageHealthScore = totalServers
    ? Math.round(servers.reduce((sum, server) => sum + server.healthScore, 0) / totalServers)
    : 0;
  const averageLatencyMs = totalServers
    ? Math.round(servers.reduce((sum, server) => sum + server.latencyMs, 0) / totalServers)
    : 0;

  return {
    totalServers,
    healthyServers,
    warningServers,
    criticalServers,
    unknownServers,
    openIncidents,
    acknowledgedIncidents,
    resolvedIncidents,
    criticalIncidents,
    averageHealthScore,
    averageLatencyMs,
    slaRiskPercent: calculateSlaRiskPercent({ totalServers, criticalServers, warningServers, openIncidents, criticalIncidents }),
    meanTimeToAcknowledgeMinutes: 0,
    meanTimeToResolveMinutes: 0
  };
}

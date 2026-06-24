import { describe, expect, it } from 'vitest';
import { calculateSlaRiskPercent, summarizeInMemory } from '@/lib/services/analytics';
import type { IncidentRecord, ServerRecord } from '@/types/domain';

const server = (id: string, status: ServerRecord['status'], healthScore: number, latencyMs = 100): ServerRecord => ({
  id,
  ownerId: 'u1',
  name: `server-${id}`,
  hostname: `${id}.internal`,
  region: 'eu-west-1',
  environment: 'production',
  serviceTier: 'standard',
  checkIntervalSeconds: 30,
  status,
  healthScore,
  cpuPercent: 10,
  memoryPercent: 20,
  diskPercent: 30,
  latencyMs,
  uptimeSeconds: 100,
  lastSeenAt: null,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString()
});

const incident = (id: string, status: IncidentRecord['status'], severity: IncidentRecord['severity']): IncidentRecord => ({
  id,
  ownerId: 'u1',
  serverId: 's1',
  title: 'incident',
  description: 'incident description',
  severity,
  status,
  source: 'manual',
  rootCause: null,
  openedAt: new Date(0).toISOString(),
  acknowledgedAt: null,
  resolvedAt: null,
  updatedAt: new Date(0).toISOString()
});

describe('analytics', () => {
  it('calculates SLA risk from degraded servers and active incidents', () => {
    expect(calculateSlaRiskPercent({ totalServers: 0, criticalServers: 0, warningServers: 0, openIncidents: 0, criticalIncidents: 0 })).toBe(0);
    expect(calculateSlaRiskPercent({ totalServers: 4, criticalServers: 1, warningServers: 1, openIncidents: 2, criticalIncidents: 1 })).toBeGreaterThan(40);
  });

  it('summarizes servers and incidents deterministically', () => {
    const summary = summarizeInMemory(
      [server('s1', 'healthy', 96, 80), server('s2', 'warning', 66, 400), server('s3', 'critical', 22, 1500)],
      [incident('i1', 'open', 'critical'), incident('i2', 'acknowledged', 'warning'), incident('i3', 'resolved', 'info')]
    );
    expect(summary.totalServers).toBe(3);
    expect(summary.healthyServers).toBe(1);
    expect(summary.warningServers).toBe(1);
    expect(summary.criticalServers).toBe(1);
    expect(summary.openIncidents).toBe(1);
    expect(summary.acknowledgedIncidents).toBe(1);
    expect(summary.resolvedIncidents).toBe(1);
    expect(summary.criticalIncidents).toBe(1);
    expect(summary.averageHealthScore).toBe(61);
    expect(summary.averageLatencyMs).toBe(660);
  });
});

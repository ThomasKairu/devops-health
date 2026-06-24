import { describe, expect, it } from 'vitest';
import { buildIncidentDescription, buildIncidentTitle, calculateHealthScore, classifyServerHealth, shouldAutoOpenIncident } from '@/lib/services/incident-engine';

const base = {
  cpuPercent: 30,
  memoryPercent: 40,
  diskPercent: 50,
  latencyMs: 80,
  serviceTier: 'critical' as const
};

describe('incident engine', () => {
  it('classifies normal signals as healthy without opening an incident', () => {
    const result = classifyServerHealth(base);
    expect(result.status).toBe('healthy');
    expect(result.severity).toBeNull();
    expect(result.healthScore).toBeGreaterThan(60);
    expect(shouldAutoOpenIncident(result)).toBe(false);
  });

  it('escalates critical CPU and latency for critical service tiers', () => {
    const result = classifyServerHealth({ ...base, cpuPercent: 98, latencyMs: 900 });
    expect(result.status).toBe('critical');
    expect(result.severity).toBe('critical');
    expect(result.reasons).toContain('CPU saturation is critical');
    expect(result.reasons).toContain('Latency breached critical service tier threshold');
    expect(shouldAutoOpenIncident(result)).toBe(true);
    expect(buildIncidentTitle('payments-api', result)).toBe('Critical health breach on payments-api');
    expect(buildIncidentDescription(result)).toContain('CPU saturation');
  });

  it('uses service tier latency thresholds instead of one generic threshold', () => {
    const criticalTier = classifyServerHealth({ ...base, serviceTier: 'critical', latencyMs: 1000 });
    const batchTier = classifyServerHealth({ ...base, serviceTier: 'batch', latencyMs: 1000 });
    expect(criticalTier.status).toBe('critical');
    expect(batchTier.status).toBe('warning');
  });

  it('keeps health score in a deterministic 0 to 100 range', () => {
    expect(calculateHealthScore({ ...base, cpuPercent: 100, memoryPercent: 100, diskPercent: 100, latencyMs: 999999 })).toBe(0);
    expect(calculateHealthScore(base)).toBeLessThanOrEqual(100);
  });
});

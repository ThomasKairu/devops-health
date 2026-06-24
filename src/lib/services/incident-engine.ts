import type { IncidentSeverity, ServerStatus, ServiceTier } from '@/types/domain';

export interface HealthInput {
  cpuPercent: number;
  memoryPercent: number;
  diskPercent: number;
  latencyMs: number;
  serviceTier: ServiceTier;
}

export interface HealthClassification {
  status: ServerStatus;
  severity: IncidentSeverity | null;
  healthScore: number;
  reasons: string[];
}

const tierLatencyLimit: Record<ServiceTier, { warning: number; critical: number }> = {
  critical: { warning: 250, critical: 700 },
  standard: { warning: 500, critical: 1_200 },
  batch: { warning: 900, critical: 2_000 }
};

export function calculateHealthScore(input: HealthInput): number {
  const latencyLimits = tierLatencyLimit[input.serviceTier];
  const cpuPenalty = input.cpuPercent * 0.28;
  const memoryPenalty = input.memoryPercent * 0.26;
  const diskPenalty = input.diskPercent * 0.26;
  const latencyPenalty = Math.min(100, (input.latencyMs / latencyLimits.critical) * 100) * 0.2;
  return Math.max(0, Math.round(100 - (cpuPenalty + memoryPenalty + diskPenalty + latencyPenalty)));
}

export function classifyServerHealth(input: HealthInput): HealthClassification {
  const reasons: string[] = [];
  const latencyLimits = tierLatencyLimit[input.serviceTier];

  if (input.cpuPercent >= 95) reasons.push('CPU saturation is critical');
  else if (input.cpuPercent >= 82) reasons.push('CPU usage is elevated');

  if (input.memoryPercent >= 94) reasons.push('Memory pressure is critical');
  else if (input.memoryPercent >= 84) reasons.push('Memory usage is elevated');

  if (input.diskPercent >= 92) reasons.push('Disk capacity is critical');
  else if (input.diskPercent >= 82) reasons.push('Disk capacity is elevated');

  if (input.latencyMs >= latencyLimits.critical) reasons.push('Latency breached critical service tier threshold');
  else if (input.latencyMs >= latencyLimits.warning) reasons.push('Latency breached warning service tier threshold');

  const score = calculateHealthScore(input);
  const hasCritical = reasons.some((reason) => reason.includes('critical')) || score < 35;
  const hasWarning = reasons.length > 0 || score < 60;

  if (hasCritical) {
    return { status: 'critical', severity: 'critical', healthScore: score, reasons };
  }
  if (hasWarning) {
    return { status: 'warning', severity: 'warning', healthScore: score, reasons };
  }
  return { status: 'healthy', severity: null, healthScore: score, reasons: ['All monitored signals are within threshold'] };
}

export function shouldAutoOpenIncident(classification: HealthClassification): boolean {
  return classification.status === 'warning' || classification.status === 'critical';
}

export function buildIncidentTitle(serverName: string, classification: HealthClassification): string {
  const prefix = classification.status === 'critical' ? 'Critical health breach' : 'Warning health degradation';
  return `${prefix} on ${serverName}`;
}

export function buildIncidentDescription(classification: HealthClassification): string {
  return classification.reasons.join('; ');
}

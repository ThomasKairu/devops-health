export type UserRole = 'operator' | 'admin';
export type ServerStatus = 'healthy' | 'warning' | 'critical' | 'unknown';
export type Environment = 'production' | 'staging' | 'development';
export type ServiceTier = 'critical' | 'standard' | 'batch';
export type IncidentSeverity = 'info' | 'warning' | 'critical';
export type IncidentStatus = 'open' | 'acknowledged' | 'resolved';
export type IncidentSource = 'manual' | 'metric-threshold';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ServerRecord {
  id: string;
  ownerId: string;
  name: string;
  hostname: string;
  region: string;
  environment: Environment;
  serviceTier: ServiceTier;
  checkIntervalSeconds: number;
  status: ServerStatus;
  healthScore: number;
  cpuPercent: number;
  memoryPercent: number;
  diskPercent: number;
  latencyMs: number;
  uptimeSeconds: number;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MetricSampleInput {
  serverId: string;
  cpuPercent: number;
  memoryPercent: number;
  diskPercent: number;
  latencyMs: number;
  networkRxKbps: number;
  networkTxKbps: number;
  uptimeSeconds: number;
  sampledAt?: string;
}

export interface IncidentRecord {
  id: string;
  ownerId: string;
  serverId: string;
  serverName?: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  source: IncidentSource;
  rootCause: string | null;
  openedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  updatedAt: string;
}

export interface DashboardSummary {
  totalServers: number;
  healthyServers: number;
  warningServers: number;
  criticalServers: number;
  unknownServers: number;
  openIncidents: number;
  acknowledgedIncidents: number;
  resolvedIncidents: number;
  criticalIncidents: number;
  averageHealthScore: number;
  averageLatencyMs: number;
  slaRiskPercent: number;
  meanTimeToAcknowledgeMinutes: number;
  meanTimeToResolveMinutes: number;
}

export interface TrendPoint {
  label: string;
  avgCpu: number;
  avgMemory: number;
  avgLatency: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  servers: ServerRecord[];
  incidents: IncidentRecord[];
  trends: TrendPoint[];
}

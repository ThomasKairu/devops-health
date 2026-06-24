import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(128).regex(/[A-Z]/, 'Password must contain an uppercase letter').regex(/[0-9]/, 'Password must contain a number')
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128)
});

export const serverCreateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  hostname: z.string().trim().min(3).max(255),
  region: z.string().trim().min(2).max(80),
  environment: z.enum(['production', 'staging', 'development']),
  serviceTier: z.enum(['critical', 'standard', 'batch']).default('standard'),
  checkIntervalSeconds: z.coerce.number().int().min(10).max(3600).default(30)
});

export const serverUpdateSchema = serverCreateSchema.partial();

export const metricIngestSchema = z.object({
  serverId: z.string().uuid(),
  cpuPercent: z.coerce.number().min(0).max(100),
  memoryPercent: z.coerce.number().min(0).max(100),
  diskPercent: z.coerce.number().min(0).max(100),
  latencyMs: z.coerce.number().int().min(0).max(120_000),
  networkRxKbps: z.coerce.number().int().min(0).default(0),
  networkTxKbps: z.coerce.number().int().min(0).default(0),
  uptimeSeconds: z.coerce.number().int().min(0).default(0),
  sampledAt: z.string().datetime().optional()
});

export const incidentCreateSchema = z.object({
  serverId: z.string().uuid(),
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(2000),
  severity: z.enum(['info', 'warning', 'critical']).default('warning')
});

export const incidentUpdateSchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved']).optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  rootCause: z.string().trim().max(2000).optional().nullable(),
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(10).max(2000).optional()
});

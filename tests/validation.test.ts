import { describe, expect, it } from 'vitest';
import { metricIngestSchema, serverCreateSchema, signupSchema } from '@/lib/validation/schemas';

describe('request validation', () => {
  it('normalizes signup emails and enforces password strength', () => {
    const parsed = signupSchema.parse({ name: 'Thomas', email: 'THOMAS@EXAMPLE.COM', password: 'Str0ngPass!2026' });
    expect(parsed.email).toBe('thomas@example.com');
    expect(() => signupSchema.parse({ name: 'Thomas', email: 'bad', password: 'weak' })).toThrow();
  });

  it('accepts server create defaults and rejects invalid environments', () => {
    const parsed = serverCreateSchema.parse({ name: 'API Node', hostname: 'api.internal', region: 'eu', environment: 'production' });
    expect(parsed.serviceTier).toBe('standard');
    expect(parsed.checkIntervalSeconds).toBe(30);
    expect(() => serverCreateSchema.parse({ ...parsed, environment: 'qa' })).toThrow();
  });

  it('rejects malformed metric values before they reach SQL', () => {
    expect(() => metricIngestSchema.parse({ serverId: 'not-a-uuid', cpuPercent: 101, memoryPercent: 50, diskPercent: 40, latencyMs: -1 })).toThrow();
  });
});

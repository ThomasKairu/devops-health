import 'server-only';
import { getRedis } from '@/lib/redis/client';
import { dashboardKey, incidentCountKey } from '@/lib/redis/keys';

export async function getJsonCache<T>(key: string): Promise<T | null> {
  const raw = await getRedis().get(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function setJsonCache(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  await getRedis().set(key, JSON.stringify(value), 'EX', ttlSeconds);
}

export async function invalidateDashboardCache(userId: string): Promise<void> {
  await getRedis().del(dashboardKey(userId), incidentCountKey(userId));
}

import 'server-only';
import Redis from 'ioredis';

declare global {
  // eslint-disable-next-line no-var
  var __opsMonitorRedis: Redis | undefined;
}

export function getRedis(): Redis {
  if (!globalThis.__opsMonitorRedis) {
    const url = process.env.REDIS_URL;
    if (!url) {
      throw new Error('REDIS_URL is required for sessions, caching, and real-time events');
    }
    globalThis.__opsMonitorRedis = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false
    });
  }
  return globalThis.__opsMonitorRedis;
}

export function createRedisSubscriber(): Redis {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error('REDIS_URL is required for Redis pub/sub');
  }
  return new Redis(url, { maxRetriesPerRequest: 2 });
}

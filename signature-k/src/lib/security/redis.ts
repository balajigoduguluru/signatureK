import Redis from 'ioredis';
import { logger } from '@/lib/observability/logger';

interface GlobalRedisState {
  client?: Redis | null;
  unavailableUntil?: number;
  warnedUnavailable?: boolean;
}

const globalForRedis = globalThis as typeof globalThis & {
  __skRedisState?: GlobalRedisState;
};

const state: GlobalRedisState =
  globalForRedis.__skRedisState ?? {};

if (!globalForRedis.__skRedisState) {
  globalForRedis.__skRedisState = state;
}

const REDIS_COOLDOWN_MS = 30_000;

export function markRedisUnavailable(reason: string): void {
  state.unavailableUntil = Date.now() + REDIS_COOLDOWN_MS;
  if (!state.warnedUnavailable) {
    state.warnedUnavailable = true;
    logger.warn(
      { event: 'redis.fallback_memory', reason },
      'Redis unavailable; using in-memory fallback'
    );
  }
}

export async function getRedisClient(): Promise<Redis | null> {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    return null;
  }

  if (state.unavailableUntil && Date.now() < state.unavailableUntil) {
    return null;
  }

  if (!state.client) {
    const client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 1_500,
      commandTimeout: 1_500,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 1) return null;
        return 250;
      },
    });

    client.on('error', (err) => {
      markRedisUnavailable(err.message);
    });

    client.on('ready', () => {
      state.unavailableUntil = undefined;
      state.warnedUnavailable = false;
    });

    state.client = client;
  }

  try {
    if (state.client.status === 'wait') {
      await state.client.connect();
    }
    if (state.client.status !== 'ready') {
      return null;
    }
    return state.client;
  } catch (err) {
    markRedisUnavailable(err instanceof Error ? err.message : 'connect failed');
    return null;
  }
}

import { performance } from 'node:perf_hooks';
import { logger } from '@/lib/observability/logger';
import { traceAsyncSpan } from '@/lib/observability/sentryNode';
import { getRedisClient, markRedisUnavailable } from '@/lib/security/redis';

export const CACHE_PREFIXES = {
  PRICING: 'sk:cache:pricing:',
  PORTFOLIO: 'sk:cache:portfolio:',
} as const;

export const CACHE_KEYS = {
  PRICING_ACTIVE: 'sk:cache:pricing:active:v1',
  PORTFOLIO_PUBLIC: 'sk:cache:portfolio:public:v1',
} as const;

export const DEFAULT_CACHE_TTL_SECONDS = 300;
export const DEFAULT_L1_TTL_MS = 2_000;

export type CacheSource = 'l1-memory' | 'redis' | 'memory-fallback' | 'origin';

export interface CacheOptions {
  ttlSeconds?: number;
  /**
   * Short in-process L1 micro-cache TTL in ms for sub-millisecond reads.
   * Set to `0` to read directly from L2 (Redis / fallback store).
   */
  l1TtlMs?: number;
}

export interface CacheReadResult<T> {
  key: string;
  data: T;
  hit: boolean;
  source: CacheSource;
  latencyMs: number;
}

interface MemoryCacheEntry {
  valueJson: string;
  expiresAtMs: number;
}

interface GlobalCacheState {
  l1Store: Map<string, MemoryCacheEntry>;
  l2FallbackStore: Map<string, MemoryCacheEntry>;
}

const globalForCache = globalThis as typeof globalThis & {
  __skRedisCacheState?: GlobalCacheState;
};

const cacheState: GlobalCacheState = globalForCache.__skRedisCacheState ?? {
  l1Store: new Map<string, MemoryCacheEntry>(),
  l2FallbackStore: new Map<string, MemoryCacheEntry>(),
};

if (!globalForCache.__skRedisCacheState) {
  globalForCache.__skRedisCacheState = cacheState;
}

const MAX_LOCAL_CACHE_ENTRIES = 500;

function pruneStoreIfNeeded(store: Map<string, MemoryCacheEntry>, now: number) {
  if (store.size <= MAX_LOCAL_CACHE_ENTRIES) return;
  for (const [entryKey, entry] of store.entries()) {
    if (entry.expiresAtMs <= now) {
      store.delete(entryKey);
    }
  }
  if (store.size > MAX_LOCAL_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }
}

function readLocalEntry<T>(
  store: Map<string, MemoryCacheEntry>,
  key: string,
  now: number
): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAtMs <= now) {
    store.delete(key);
    return null;
  }
  return JSON.parse(entry.valueJson) as T;
}

function writeLocalEntry(
  store: Map<string, MemoryCacheEntry>,
  key: string,
  valueJson: string,
  ttlMs: number,
  now: number
): void {
  if (ttlMs <= 0) return;
  pruneStoreIfNeeded(store, now);
  store.set(key, {
    valueJson,
    expiresAtMs: now + ttlMs,
  });
}

export function resetCacheStoresForTest(): void {
  cacheState.l1Store.clear();
  cacheState.l2FallbackStore.clear();
}

/**
 * Cache-aside reader/writer backed by L1 sub-millisecond in-process memory +
 * L2 Redis (falling back cleanly to L2 memory store when Redis is unavailable).
 */
export async function getOrSetCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions = {}
): Promise<CacheReadResult<T>> {
  const ttlSeconds = options.ttlSeconds ?? DEFAULT_CACHE_TTL_SECONDS;
  const ttlMs = Math.max(1_000, ttlSeconds * 1_000);
  const l1TtlMs = Math.min(options.l1TtlMs ?? DEFAULT_L1_TTL_MS, ttlMs);

  const startedAt = performance.now();
  const now = Date.now();

  // Tier 1: Sub-millisecond L1 read-through
  if (l1TtlMs > 0) {
    const l1Hit = readLocalEntry<T>(cacheState.l1Store, key, now);
    if (l1Hit !== null) {
      const latencyMs = Number((performance.now() - startedAt).toFixed(3));
      return {
        key,
        data: l1Hit,
        hit: true,
        source: 'l1-memory',
        latencyMs,
      };
    }
  }

  return traceAsyncSpan(
    {
      name: `cache.getOrSet ${key}`,
      op: 'cache.get',
      attributes: {
        'cache.key': key,
        'cache.ttl': ttlSeconds,
      },
    },
    async () => {
      // Tier 2: Distributed Redis read (or memory fallback)
      const redis = await getRedisClient();
      if (redis) {
        try {
          const cachedJson = await redis.get(key);
          if (cachedJson !== null) {
            const parsed = JSON.parse(cachedJson) as T;
            writeLocalEntry(
              cacheState.l1Store,
              key,
              cachedJson,
              l1TtlMs,
              Date.now()
            );
            const latencyMs = Number((performance.now() - startedAt).toFixed(3));
            return {
              key,
              data: parsed,
              hit: true,
              source: 'redis',
              latencyMs,
            };
          }
        } catch (err) {
          markRedisUnavailable(
            err instanceof Error ? err.message : 'redis cache read failed'
          );
        }
      } else {
        const memHit = readLocalEntry<T>(
          cacheState.l2FallbackStore,
          key,
          Date.now()
        );
        if (memHit !== null) {
          writeLocalEntry(
            cacheState.l1Store,
            key,
            JSON.stringify(memHit),
            l1TtlMs,
            Date.now()
          );
          const latencyMs = Number((performance.now() - startedAt).toFixed(3));
          return {
            key,
            data: memHit,
            hit: true,
            source: 'memory-fallback',
            latencyMs,
          };
        }
      }

      // Origin load on cache miss
      const freshData = await fetcher();
      const serialized = JSON.stringify(freshData);
      const writeNow = Date.now();

      writeLocalEntry(cacheState.l1Store, key, serialized, l1TtlMs, writeNow);

      const redisForWrite = await getRedisClient();
      if (redisForWrite) {
        try {
          await redisForWrite.set(key, serialized, 'EX', ttlSeconds);
        } catch (err) {
          markRedisUnavailable(
            err instanceof Error ? err.message : 'redis cache write failed'
          );
          writeLocalEntry(
            cacheState.l2FallbackStore,
            key,
            serialized,
            ttlMs,
            writeNow
          );
        }
      } else {
        writeLocalEntry(
          cacheState.l2FallbackStore,
          key,
          serialized,
          ttlMs,
          writeNow
        );
      }

      const latencyMs = Number((performance.now() - startedAt).toFixed(3));
      logger.info(
        {
          event: 'cache.miss_populated',
          key,
          ttlSeconds,
          latencyMs,
          backend: redisForWrite ? 'redis' : 'memory-fallback',
        },
        'Cache miss populated from origin'
      );

      return {
        key,
        data: freshData,
        hit: false,
        source: 'origin',
        latencyMs,
      };
    }
  );
}

/**
 * Deletes an exact cache key across L1 and L2 (Redis + memory fallback).
 */
export async function invalidateCacheKey(
  key: string
): Promise<{ deletedCount: number; backend: 'redis' | 'memory' }> {
  let deletedCount = 0;
  if (cacheState.l1Store.delete(key)) deletedCount += 1;
  if (cacheState.l2FallbackStore.delete(key)) deletedCount += 1;

  const redis = await getRedisClient();
  if (redis) {
    try {
      const removed = await redis.del(key);
      deletedCount += removed;
      logger.info(
        { event: 'cache.invalidated', key, removed, backend: 'redis' },
        'Cache key invalidated'
      );
      return { deletedCount, backend: 'redis' };
    } catch (err) {
      markRedisUnavailable(
        err instanceof Error ? err.message : 'redis cache delete failed'
      );
    }
  }

  logger.info(
    { event: 'cache.invalidated', key, deletedCount, backend: 'memory' },
    'Cache key invalidated'
  );
  return { deletedCount, backend: 'memory' };
}

/**
 * Cursor-scans (`SCAN`) and removes all keys matching a prefix safely without blocking Redis.
 */
export async function invalidateCachePrefix(
  prefix: string
): Promise<{ deletedCount: number; backend: 'redis' | 'memory' }> {
  let deletedCount = 0;

  for (const key of cacheState.l1Store.keys()) {
    if (key.startsWith(prefix)) {
      cacheState.l1Store.delete(key);
      deletedCount += 1;
    }
  }

  for (const key of cacheState.l2FallbackStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheState.l2FallbackStore.delete(key);
      deletedCount += 1;
    }
  }

  const redis = await getRedisClient();
  if (redis) {
    try {
      let cursor = '0';
      let redisDeleted = 0;
      do {
        const [nextCursor, matchedKeys] = await redis.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100
        );
        cursor = nextCursor;
        if (matchedKeys.length > 0) {
          redisDeleted += await redis.del(...matchedKeys);
        }
      } while (cursor !== '0');

      deletedCount += redisDeleted;
      logger.info(
        {
          event: 'cache.prefix_invalidated',
          prefix,
          redisDeleted,
          backend: 'redis',
        },
        'Cache prefix invalidated'
      );
      return { deletedCount, backend: 'redis' };
    } catch (err) {
      markRedisUnavailable(
        err instanceof Error ? err.message : 'redis prefix scan failed'
      );
    }
  }

  logger.info(
    {
      event: 'cache.prefix_invalidated',
      prefix,
      deletedCount,
      backend: 'memory',
    },
    'Cache prefix invalidated'
  );
  return { deletedCount, backend: 'memory' };
}

export async function invalidatePricingCache() {
  return invalidateCachePrefix(CACHE_PREFIXES.PRICING);
}

export async function invalidatePortfolioCache() {
  return invalidateCachePrefix(CACHE_PREFIXES.PORTFOLIO);
}

export async function getCachedActivePricingMatrix<T>(
  loader: () => Promise<T>,
  options: CacheOptions = {}
): Promise<CacheReadResult<T>> {
  return getOrSetCache<T>(CACHE_KEYS.PRICING_ACTIVE, loader, {
    ttlSeconds: DEFAULT_CACHE_TTL_SECONDS,
    ...options,
  });
}

export async function getCachedPublicPortfolio<T>(
  loader: () => Promise<T>,
  options: CacheOptions = {}
): Promise<CacheReadResult<T>> {
  return getOrSetCache<T>(CACHE_KEYS.PORTFOLIO_PUBLIC, loader, {
    ttlSeconds: DEFAULT_CACHE_TTL_SECONDS,
    ...options,
  });
}

export function applyCacheHeaders(
  headers: Headers,
  result: Pick<CacheReadResult<unknown>, 'hit' | 'source' | 'latencyMs'>,
  maxAgeSeconds = 60
): void {
  headers.set('X-Cache', result.hit ? 'HIT' : 'MISS');
  headers.set('X-Cache-Backend', result.source);
  headers.set('X-Cache-Latency-Ms', result.latencyMs.toFixed(3));
  headers.set(
    'Cache-Control',
    `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 5}`
  );
}

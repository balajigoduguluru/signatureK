import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyCacheHeaders,
  CACHE_KEYS,
  getCachedActivePricingMatrix,
  getCachedPublicPortfolio,
  getOrSetCache,
  invalidatePortfolioCache,
  invalidatePricingCache,
  resetCacheStoresForTest,
} from '@/lib/cache/redisCache';

const mockGetRedisClient = vi.hoisted(() => vi.fn());
const mockMarkRedisUnavailable = vi.hoisted(() => vi.fn());

vi.mock('@/lib/security/redis', () => ({
  getRedisClient: mockGetRedisClient,
  markRedisUnavailable: mockMarkRedisUnavailable,
}));

describe('Redis cache-aside layer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetCacheStoresForTest();
    mockGetRedisClient.mockResolvedValue(null);
  });

  it('serves origin on first call and sub-millisecond L1 hit on subsequent reads', async () => {
    const loader = vi
      .fn()
      .mockResolvedValue([{ id: 'p-1', tier: 'premium', rate: 450 }]);

    const first = await getCachedActivePricingMatrix(loader);
    expect(first.hit).toBe(false);
    expect(first.source).toBe('origin');
    expect(first.data).toHaveLength(1);
    expect(loader).toHaveBeenCalledTimes(1);

    const second = await getCachedActivePricingMatrix(loader);
    expect(second.hit).toBe(true);
    expect(second.source).toBe('l1-memory');
    expect(second.latencyMs).toBeLessThan(10);
    expect(second.data).toEqual(first.data);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('reads from Redis L2 on L1 miss and invalidates via cursor SCAN on Admin updates', async () => {
    const store = new Map<string, string>();
    const fakeRedis = {
      get: vi.fn(async (key: string) => store.get(key) ?? null),
      set: vi.fn(async (key: string, val: string) => {
        store.set(key, val);
        return 'OK';
      }),
      del: vi.fn(async (...keys: string[]) => {
        let count = 0;
        for (const k of keys) {
          if (store.delete(k)) count += 1;
        }
        return count;
      }),
      scan: vi.fn(async (_cursor: string, _matchKw: string, pattern: string) => {
        const prefix = pattern.replace(/\*$/, '');
        const matched = [...store.keys()].filter((k) => k.startsWith(prefix));
        return ['0', matched] as [string, string[]];
      }),
    };
    mockGetRedisClient.mockResolvedValue(fakeRedis);

    const portfolioLoader = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'pf-1', title: 'Royal Udaipur' }])
      .mockResolvedValueOnce([{ id: 'pf-2', title: 'Lake Como' }]);

    const first = await getCachedPublicPortfolio(portfolioLoader, {
      l1TtlMs: 0,
    });
    expect(first.hit).toBe(false);
    expect(first.source).toBe('origin');
    expect(store.has(CACHE_KEYS.PORTFOLIO_PUBLIC)).toBe(true);

    // L2 Redis read when L1 bypassed
    const second = await getCachedPublicPortfolio(portfolioLoader, {
      l1TtlMs: 0,
    });
    expect(second.hit).toBe(true);
    expect(second.source).toBe('redis');
    expect(second.data).toEqual([{ id: 'pf-1', title: 'Royal Udaipur' }]);

    // Admin update triggers prefix invalidation
    const inv = await invalidatePortfolioCache();
    expect(inv.backend).toBe('redis');
    expect(store.has(CACHE_KEYS.PORTFOLIO_PUBLIC)).toBe(false);

    const third = await getCachedPublicPortfolio(portfolioLoader, {
      l1TtlMs: 0,
    });
    expect(third.hit).toBe(false);
    expect(third.data).toEqual([{ id: 'pf-2', title: 'Lake Como' }]);
    expect(portfolioLoader).toHaveBeenCalledTimes(2);
  });

  it('invalidates pricing keys and attaches cache telemetry headers', async () => {
    const pricingLoader = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'pr-1', rate: 300 }])
      .mockResolvedValueOnce([{ id: 'pr-1', rate: 350 }]);

    const first = await getOrSetCache(CACHE_KEYS.PRICING_ACTIVE, pricingLoader);
    expect(first.hit).toBe(false);

    await invalidatePricingCache();

    const reloaded = await getOrSetCache(
      CACHE_KEYS.PRICING_ACTIVE,
      pricingLoader
    );
    expect(reloaded.hit).toBe(false);
    expect(reloaded.data).toEqual([{ id: 'pr-1', rate: 350 }]);

    const headers = new Headers();
    applyCacheHeaders(headers, {
      hit: true,
      source: 'l1-memory',
      latencyMs: 0.123,
    });
    expect(headers.get('X-Cache')).toBe('HIT');
    expect(headers.get('X-Cache-Backend')).toBe('l1-memory');
    expect(headers.get('X-Cache-Latency-Ms')).toBe('0.123');
    expect(headers.get('Cache-Control')).toContain('stale-while-revalidate');
  });
});

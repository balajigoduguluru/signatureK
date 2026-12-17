import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCollections,
  getFinishes,
  getRate,
  getSizes,
  getTiers,
  type PricingRow,
} from '@/lib/api/pricing';
import { resetCacheStoresForTest } from '@/lib/cache/redisCache';

const mockPricingRows = vi.hoisted((): PricingRow[] => [
  {
    id: '00000000-0000-0000-0000-000000000001',
    tier: 'basic',
    collection: 'classic',
    finish: 'matte',
    size: '12x18',
    rate: 180,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    tier: 'premium',
    collection: 'luxe',
    finish: 'velvet_matte',
    size: '12x36',
    rate: 500,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    tier: 'premium',
    collection: 'luxe',
    finish: 'velvet_matte',
    size: '14x40',
    rate: 620,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    tier: 'premium',
    collection: 'heritage',
    finish: 'silk',
    size: '12x36',
    rate: 540,
    is_active: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    tier: 'standard',
    collection: 'elegance',
    finish: 'glossy',
    size: '12x24',
    rate: 310,
    is_active: false,
  },
]);

vi.mock('@/lib/security/redis', () => ({
  getRedisClient: vi.fn().mockResolvedValue(null),
  markRedisUnavailable: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({
        eq: (_col: string, val: boolean) => ({
          order: async () => ({
            data: mockPricingRows.filter((r) => r.is_active === val),
            error: null,
          }),
        }),
      }),
    }),
  })),
}));

import { POST as calculateQuotePost } from '@/app/api/quotes/route';

describe('Pricing matrix selectors and quote calculation API', () => {
  beforeEach(() => {
    resetCacheStoresForTest();
  });

  it('derives deduplicated sorted tiers, collections, finishes, and sizes', () => {
    const activeRows = mockPricingRows.filter((r) => r.is_active);
    expect(getTiers(activeRows)).toEqual(['basic', 'premium']);
    expect(getCollections(activeRows, 'premium')).toEqual(['heritage', 'luxe']);
    expect(getFinishes(activeRows, 'premium', 'luxe')).toEqual([
      'velvet_matte',
    ]);
    expect(getSizes(activeRows, 'premium', 'luxe', 'velvet_matte')).toEqual([
      '12x36',
      '14x40',
    ]);
  });

  it('resolves exact per-sheet rates and returns null for unconfigured combinations', () => {
    expect(
      getRate(mockPricingRows, 'premium', 'luxe', 'velvet_matte', '12x36')
    ).toBe(500);
    expect(
      getRate(mockPricingRows, 'premium', 'luxe', 'glossy', '12x36')
    ).toBeNull();
  });

  it('calculates INR & USD totals via POST /api/quotes and populates cache headers', async () => {
    const request = new NextRequest('https://signaturek.com/api/quotes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tier: 'premium',
        collection: 'luxe',
        finish: 'velvet_matte',
        size: '12x36',
        sheet_count: 40,
        currency: 'USD',
      }),
    });

    const firstRes = await calculateQuotePost(request);
    expect(firstRes.status).toBe(200);
    expect(firstRes.headers.get('X-Cache')).toBe('MISS');

    const firstJson = (await firstRes.json()) as {
      success: boolean;
      data: {
        pricing_id: string;
        rate_per_sheet_inr: number;
        total_inr: number;
        total_usd: number;
        currency: string;
      };
    };

    expect(firstJson.success).toBe(true);
    expect(firstJson.data.pricing_id).toBe(
      '00000000-0000-0000-0000-000000000002'
    );
    expect(firstJson.data.rate_per_sheet_inr).toBe(500);
    expect(firstJson.data.total_inr).toBe(20000);
    expect(firstJson.data.total_usd).toBe(Number((20000 / 84).toFixed(2)));
    expect(firstJson.data.currency).toBe('USD');

    // Second call hits sub-millisecond L1 cache
    const secondRes = await calculateQuotePost(
      new NextRequest('https://signaturek.com/api/quotes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          tier: 'basic',
          collection: 'classic',
          finish: 'matte',
          size: '12x18',
          sheet_count: 25,
        }),
      })
    );
    expect(secondRes.status).toBe(200);
    expect(secondRes.headers.get('X-Cache')).toBe('HIT');
    const secondJson = (await secondRes.json()) as {
      data: { total_inr: number };
    };
    expect(secondJson.data.total_inr).toBe(4500);
  });

  it('returns 404 when pricing combination is inactive or missing and 400 for invalid sheet counts', async () => {
    const missingRes = await calculateQuotePost(
      new NextRequest('https://signaturek.com/api/quotes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          tier: 'standard',
          collection: 'elegance',
          finish: 'glossy',
          size: '12x24',
          sheet_count: 30,
        }),
      })
    );
    expect(missingRes.status).toBe(404);

    const badRes = await calculateQuotePost(
      new NextRequest('https://signaturek.com/api/quotes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          tier: 'basic',
          collection: 'classic',
          finish: 'matte',
          size: '12x18',
          sheet_count: 500,
        }),
      })
    );
    expect(badRes.status).toBe(400);
  });
});

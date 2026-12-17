import { describe, expect, it } from 'vitest';
import {
  MIN_SHEET_COUNT,
  MAX_SHEET_COUNT,
  DEFAULT_SHEET_COUNT,
  clampSheetCount,
  calculateQuoteBreakdown,
  type PricingRow,
} from '@/lib/api/pricing';

const SAMPLE_MATRIX: PricingRow[] = [
  {
    id: 'row-1',
    tier: 'standard',
    collection: 'classic',
    finish: 'matte',
    size: '12x36',
    rate: 320,
    is_active: true,
  },
  {
    id: 'row-2',
    tier: 'standard',
    collection: 'classic',
    finish: 'velvet_matte',
    size: '12x36',
    rate: 410,
    is_active: true,
  },
  {
    id: 'row-3',
    tier: 'premium',
    collection: 'luxe',
    finish: 'italian_leather',
    size: '14x40',
    rate: 620,
    is_active: true,
  },
];

describe('Interactive Price Calculator Widget Logic', () => {
  it('clamps sheet counts safely within atelier binding limits (10 to 100 sheets)', () => {
    expect(clampSheetCount(4)).toBe(MIN_SHEET_COUNT);
    expect(clampSheetCount(150)).toBe(MAX_SHEET_COUNT);
    expect(clampSheetCount(42.6)).toBe(43);
    expect(clampSheetCount(Number.NaN)).toBe(DEFAULT_SHEET_COUNT);
  });

  it('computes accurate total estimate and spread/photo counts when switching finishes', () => {
    const matteQuote = calculateQuoteBreakdown(SAMPLE_MATRIX, {
      tier: 'standard',
      collection: 'classic',
      finish: 'matte',
      size: '12x36',
      sheetCount: 40,
    });

    expect(matteQuote.ratePerSheet).toBe(320);
    expect(matteQuote.sheetCount).toBe(40);
    expect(matteQuote.pageCount).toBe(80);
    expect(matteQuote.estimatedTotal).toBe(12800);
    expect(matteQuote.estimatedPhotosMin).toBe(80);
    expect(matteQuote.estimatedPhotosMax).toBe(120);

    const velvetQuote = calculateQuoteBreakdown(SAMPLE_MATRIX, {
      tier: 'standard',
      collection: 'classic',
      finish: 'velvet_matte',
      size: '12x36',
      sheetCount: 40,
    });

    expect(velvetQuote.ratePerSheet).toBe(410);
    expect(velvetQuote.estimatedTotal).toBe(16400);
  });

  it('returns null rate and estimatedTotal for unavailable finish/size combinations', () => {
    const unavailable = calculateQuoteBreakdown(SAMPLE_MATRIX, {
      tier: 'premium',
      collection: 'luxe',
      finish: 'matte',
      size: '14x40',
      sheetCount: 30,
    });

    expect(unavailable.ratePerSheet).toBeNull();
    expect(unavailable.estimatedTotal).toBeNull();
    expect(unavailable.pageCount).toBe(60);
  });
});

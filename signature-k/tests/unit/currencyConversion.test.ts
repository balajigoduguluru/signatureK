import { afterEach, describe, expect, it } from 'vitest';
import {
  convertFromINR,
  formatAlbumSize,
  formatINR,
  formatPrice,
  formatUSD,
} from '@/lib/utils/currency';

const originalRate = process.env.NEXT_PUBLIC_INR_TO_USD_RATE;

afterEach(() => {
  if (originalRate === undefined) {
    delete process.env.NEXT_PUBLIC_INR_TO_USD_RATE;
  } else {
    process.env.NEXT_PUBLIC_INR_TO_USD_RATE = originalRate;
  }
});

describe('Currency conversion and photography size formatting', () => {
  it('formats Indian Rupee amounts using en-IN grouping without decimals', () => {
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(950)).toBe('₹950');
  });

  it('converts INR to USD with default rate and respects NEXT_PUBLIC_INR_TO_USD_RATE', () => {
    delete process.env.NEXT_PUBLIC_INR_TO_USD_RATE;
    expect(convertFromINR(8500, 'INR')).toBe(8500);
    expect(convertFromINR(8500, 'USD')).toBeCloseTo(100, 4);
    expect(formatUSD(100)).toBe('$100');
    expect(formatUSD(42.5)).toBe('$42.50');

    process.env.NEXT_PUBLIC_INR_TO_USD_RATE = '0.012';
    expect(convertFromINR(10000, 'USD')).toBe(120);
    expect(formatPrice(10000, 'USD')).toBe('$120');
    expect(formatPrice(10000, 'INR')).toBe('₹10,000');
  });

  it('converts album dimensions accurately between Inches and Centimeters', () => {
    expect(formatAlbumSize('12x36', 'in')).toBe('12 × 36 in');
    expect(formatAlbumSize('12x36', 'cm')).toBe('30.5 × 91.4 cm');
    expect(formatAlbumSize('10x10_inch', 'in')).toBe('10 × 10 in');
    expect(formatAlbumSize('10x10_inch', 'cm')).toBe('25.4 × 25.4 cm');
    expect(formatAlbumSize('flush_panoramic', 'cm')).toBe('Flush Panoramic');
  });
});

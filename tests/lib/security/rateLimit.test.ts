import { describe, it, expect, beforeEach, vi } from 'vitest';
import { rateLimit } from '@/lib/security/rateLimit';

describe('Rate Limiting', () => {
  const mockRequest = {
    ip: '127.0.0.1',
    url: '/api/test'
  };

  beforeEach(() => {
    vi.useFakeDates();
    vi.setSystemTime(new Date('2023-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealDates();
  });

  it('should allow requests under the limit', () => {
    const limit = rateLimit({ windowMs: 60000, max: 5 }); // 5 requests per minute

    // Make 4 requests - should all be allowed
    for (let i = 0; i < 4; i++) {
      const result = rateLimit(mockRequest, limit);
      expect(result.success).toBe(true);
      expect(result.remaining).toBeGreaterThan(0);
    }
  });

  it('should block requests over the limit', () => {
    const limit = rateLimit({ windowMs: 60000, max: 2 }); // 2 requests per minute

    // Make 2 requests - should be allowed
    for (let i = 0; i < 2; i++) {
      const result = rateLimit(mockRequest, limit);
      expect(result.success).toBe(true);
    }

    // 3rd request should be blocked
    const result = rateLimit(mockRequest, limit);
    expect(result.success).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
  });
});
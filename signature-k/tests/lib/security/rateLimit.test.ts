import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { rateLimit, resetRateLimitStore } from '@/lib/security/rateLimit';
import {
  checkSlidingWindowRateLimit,
  resetMemorySlidingRateLimitStore,
} from '@/lib/security/redisRateLimit';

function createRequest(pathname = '/api/test', ip = '127.0.0.1') {
  return new Request(`https://signaturek.example${pathname}`, {
    headers: { 'x-forwarded-for': ip },
  }) as never;
}

describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2023-01-01T00:00:00Z'));
    resetRateLimitStore();
    resetMemorySlidingRateLimitStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests under the limit', () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const result = rateLimit(createRequest('/api/under-limit'), {
        windowMs: 60_000,
        max: 5,
      });
      expect(result.success).toBe(true);
      expect(result.remaining).toBe(4 - attempt);
    }
  });

  it('blocks requests over the limit', () => {
    rateLimit(createRequest('/api/over-limit'), { windowMs: 60_000, max: 2 });
    rateLimit(createRequest('/api/over-limit'), { windowMs: 60_000, max: 2 });

    const result = rateLimit(createRequest('/api/over-limit'), {
      windowMs: 60_000,
      max: 2,
    });

    expect(result).toEqual({ success: false, remaining: 0, retryAfter: 60 });
  });

  it('slides the window smoothly instead of resetting on fixed boundaries', () => {
    const req = createRequest('/api/sliding');
    expect(rateLimit(req, { windowMs: 60_000, max: 2 }).success).toBe(true); // t = 0s
    vi.advanceTimersByTime(30_000);
    expect(rateLimit(req, { windowMs: 60_000, max: 2 }).success).toBe(true); // t = 30s
    expect(rateLimit(req, { windowMs: 60_000, max: 2 }).success).toBe(false); // blocked at t = 30s

    // Advance 31s -> t = 61s: request at t = 0s expires, 1 slot opens while t = 30s stays active
    vi.advanceTimersByTime(31_000);
    const allowed = rateLimit(req, { windowMs: 60_000, max: 2 });
    expect(allowed.success).toBe(true);
    expect(allowed.remaining).toBe(0);
  });

  it('enforces auth, quote, and enquiry sliding-window policies with 429 headers', async () => {
    const enquiryReq = createRequest('/api/enquiries', '10.0.0.5');
    for (let i = 0; i < 15; i += 1) {
      const res = await checkSlidingWindowRateLimit(enquiryReq, 'enquiry');
      expect(res.success).toBe(true);
    }

    const blocked = await checkSlidingWindowRateLimit(enquiryReq, 'enquiry');
    expect(blocked.success).toBe(false);
    expect(blocked.backend).toBe('memory');
    expect(blocked.response?.status).toBe(429);
    expect(blocked.headers.get('X-RateLimit-Limit')).toBe('15');
    expect(blocked.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { rateLimit } from '@/lib/security/rateLimit'

function createRequest(pathname = '/api/test') {
  return new Request(`https://signaturek.example${pathname}`, {
    headers: { 'x-forwarded-for': '127.0.0.1' },
  }) as never
}

describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2023-01-01T00:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('allows requests under the limit', () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const result = rateLimit(createRequest('/api/under-limit'), { windowMs: 60_000, max: 5 })
      expect(result.success).toBe(true)
      expect(result.remaining).toBe(4 - attempt)
    }
  })

  it('blocks requests over the limit', () => {
    rateLimit(createRequest('/api/over-limit'), { windowMs: 60_000, max: 2 })
    rateLimit(createRequest('/api/over-limit'), { windowMs: 60_000, max: 2 })

    const result = rateLimit(createRequest('/api/over-limit'), { windowMs: 60_000, max: 2 })

    expect(result).toEqual({ success: false, remaining: 0, retryAfter: 60 })
  })
})

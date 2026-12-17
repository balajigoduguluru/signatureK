import { NextResponse, type NextRequest } from 'next/server';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
}

interface SlidingWindowEntry {
  timestamps: number[];
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  retryAfter?: number;
  resetAt?: number;
}

export interface RateLimitResponse {
  headers: Headers;
  response: NextResponse | null;
}

const slidingWindowMap = new Map<string, SlidingWindowEntry>();

export function resetRateLimitStore(): void {
  slidingWindowMap.clear();
}

export function getClientIdentifier(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'anonymous'
  );
}

function getRateLimitKey(request: NextRequest): string {
  const pathname = request.nextUrl?.pathname ?? new URL(request.url).pathname;
  return `${getClientIdentifier(request)}:${pathname}`;
}

/**
 * Edge-compatible synchronous sliding-window rate limiter.
 * Stores per-key request timestamps and prunes entries outside [now - windowMs, now].
 */
export function rateLimit(
  request: NextRequest,
  options: RateLimitOptions,
  key = getRateLimitKey(request)
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - options.windowMs;
  const entry = slidingWindowMap.get(key) ?? { timestamps: [] };

  // Prune expired timestamps outside the sliding window
  const activeTimestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= options.max) {
    entry.timestamps = activeTimestamps;
    slidingWindowMap.set(key, entry);
    const oldest = activeTimestamps[0] ?? now;
    const resetAt = oldest + options.windowMs;
    const retryAfter = Math.max(1, Math.ceil((resetAt - now) / 1_000));

    return {
      success: false,
      remaining: 0,
      retryAfter,
    };
  }

  activeTimestamps.push(now);
  entry.timestamps = activeTimestamps;
  slidingWindowMap.set(key, entry);

  // Opportunistic cleanup to keep memory bounded
  if (slidingWindowMap.size > 10_000) {
    for (const [entryKey, record] of slidingWindowMap.entries()) {
      const latest = record.timestamps[record.timestamps.length - 1] ?? 0;
      if (latest <= windowStart) {
        slidingWindowMap.delete(entryKey);
      }
    }
  }

  return {
    success: true,
    remaining: Math.max(0, options.max - activeTimestamps.length),
  };
}

export function createRateLimiter(options: RateLimitOptions) {
  return (request: NextRequest): RateLimitResponse => {
    const key = getRateLimitKey(request);
    const result = rateLimit(request, options, key);
    const entry = slidingWindowMap.get(key);
    const oldest = entry?.timestamps[0] ?? Date.now();
    const resetTime = oldest + options.windowMs;

    const headers = new Headers({
      'X-RateLimit-Limit': options.max.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': new Date(resetTime).toISOString(),
    });

    if (result.success) {
      return { headers, response: null };
    }

    headers.set('Retry-After', (result.retryAfter ?? 1).toString());

    return {
      headers,
      response: NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Please retry shortly.',
        },
        { status: 429, headers }
      ),
    };
  };
}

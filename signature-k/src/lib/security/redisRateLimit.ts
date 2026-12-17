import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { logger } from '@/lib/observability/logger';
import { getRequestId } from '@/lib/observability/context';
import { getRedisClient, markRedisUnavailable } from './redis';
import { getClientIdentifier } from './rateLimit';

export type RateLimitPolicyName = 'auth' | 'quote' | 'enquiry' | 'api';

export interface SlidingRateLimitConfig {
  windowMs: number;
  max: number;
  prefix: string;
}

export const RATE_LIMIT_POLICIES: Record<
  RateLimitPolicyName,
  SlidingRateLimitConfig
> = {
  auth: { windowMs: 60_000, max: 10, prefix: 'sk:rl:auth' },
  quote: { windowMs: 60_000, max: 30, prefix: 'sk:rl:quote' },
  enquiry: { windowMs: 60_000, max: 15, prefix: 'sk:rl:enquiry' },
  api: { windowMs: 60_000, max: 120, prefix: 'sk:rl:api' },
};

export interface SlidingRateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter: number;
  backend: 'redis' | 'memory';
  headers: Headers;
  response: NextResponse | null;
}

/**
 * Atomic Lua sliding-window sorted set check.
 * Returns [allowed (1|0), currentCount, oldestTimestampMs].
 */
const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local max_req = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local count = redis.call('ZCARD', key)

if count >= max_req then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local oldest_ts = tonumber(oldest[2]) or now
  return {0, count, oldest_ts}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local oldest_ts = tonumber(oldest[2]) or now
return {1, count + 1, oldest_ts}
`;

const globalForMemoryStore = globalThis as typeof globalThis & {
  __skSlidingRateLimitStore?: Map<string, number[]>;
};

const memoryStore =
  globalForMemoryStore.__skSlidingRateLimitStore ?? new Map<string, number[]>();

if (!globalForMemoryStore.__skSlidingRateLimitStore) {
  globalForMemoryStore.__skSlidingRateLimitStore = memoryStore;
}

export function resetMemorySlidingRateLimitStore(): void {
  memoryStore.clear();
}

export function inferRateLimitPolicy(pathname: string): RateLimitPolicyName {
  if (pathname.startsWith('/api/auth/')) return 'auth';
  if (
    pathname.startsWith('/api/quotes') ||
    pathname.startsWith('/api/pricing')
  ) {
    return 'quote';
  }
  if (pathname.startsWith('/api/enquiries')) return 'enquiry';
  return 'api';
}

function evaluateInMemory(
  key: string,
  config: SlidingRateLimitConfig,
  now: number
): { allowed: boolean; count: number; oldestTs: number } {
  const windowStart = now - config.windowMs;
  const timestamps = (memoryStore.get(key) ?? []).filter(
    (ts) => ts > windowStart
  );

  if (timestamps.length >= config.max) {
    memoryStore.set(key, timestamps);
    return {
      allowed: false,
      count: timestamps.length,
      oldestTs: timestamps[0] ?? now,
    };
  }

  timestamps.push(now);
  memoryStore.set(key, timestamps);

  if (memoryStore.size > 10_000) {
    for (const [entryKey, list] of memoryStore.entries()) {
      const latest = list[list.length - 1] ?? 0;
      if (latest <= windowStart) {
        memoryStore.delete(entryKey);
      }
    }
  }

  return {
    allowed: true,
    count: timestamps.length,
    oldestTs: timestamps[0] ?? now,
  };
}

export async function checkSlidingWindowRateLimit(
  request: NextRequest,
  policyOrConfig: RateLimitPolicyName | SlidingRateLimitConfig = 'api'
): Promise<SlidingRateLimitResult> {
  const config =
    typeof policyOrConfig === 'string'
      ? RATE_LIMIT_POLICIES[policyOrConfig]
      : policyOrConfig;

  const pathname = request.nextUrl?.pathname ?? new URL(request.url).pathname;
  const clientIp = getClientIdentifier(request);
  const key = `${config.prefix}:${clientIp}:${pathname}`;
  const now = Date.now();

  let allowed = true;
  let count = 1;
  let oldestTs = now;
  let backend: 'redis' | 'memory' = 'memory';

  const redis = await getRedisClient();
  if (redis) {
    try {
      const member = `${now}:${randomUUID()}`;
      const rawResult = (await redis.eval(
        SLIDING_WINDOW_LUA,
        1,
        key,
        now.toString(),
        config.windowMs.toString(),
        config.max.toString(),
        member
      )) as [number, number, number];

      allowed = Number(rawResult[0]) === 1;
      count = Number(rawResult[1]);
      oldestTs = Number(rawResult[2]) || now;
      backend = 'redis';
    } catch (err) {
      markRedisUnavailable(
        err instanceof Error ? err.message : 'rate limit eval error'
      );
      const fallback = evaluateInMemory(key, config, now);
      allowed = fallback.allowed;
      count = fallback.count;
      oldestTs = fallback.oldestTs;
      backend = 'memory';
    }
  } else {
    const fallback = evaluateInMemory(key, config, now);
    allowed = fallback.allowed;
    count = fallback.count;
    oldestTs = fallback.oldestTs;
  }

  const resetAt = oldestTs + config.windowMs;
  const retryAfter = Math.max(1, Math.ceil((resetAt - now) / 1_000));
  const remaining = allowed ? Math.max(0, config.max - count) : 0;

  const headers = new Headers({
    'X-RateLimit-Limit': config.max.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': new Date(resetAt).toISOString(),
    'X-RateLimit-Policy': `${config.max};w=${Math.ceil(config.windowMs / 1_000)}`,
  });

  if (allowed) {
    return {
      success: true,
      limit: config.max,
      remaining,
      resetAt,
      retryAfter: 0,
      backend,
      headers,
      response: null,
    };
  }

  headers.set('Retry-After', retryAfter.toString());
  const requestId = getRequestId();
  if (requestId) {
    headers.set('X-Request-ID', requestId);
  }

  logger.warn(
    {
      event: 'security.rate_limit_exceeded',
      policy: config.prefix,
      backend,
      ip: clientIp,
      path: pathname,
      retryAfter,
    },
    'Sliding-window rate limit exceeded'
  );

  return {
    success: false,
    limit: config.max,
    remaining: 0,
    resetAt,
    retryAfter,
    backend,
    headers,
    response: NextResponse.json(
      {
        success: false,
        error: 'Too many requests. Please try again shortly.',
        ...(requestId ? { requestId } : {}),
      },
      { status: 429, headers }
    ),
  };
}

import { NextResponse, type NextRequest } from 'next/server'

interface RateLimitOptions {
  windowMs: number
  max: number
}

interface RateLimitRecord {
  count: number
  resetTime: number
}

export interface RateLimitResult {
  success: boolean
  remaining: number
  retryAfter?: number
}

export interface RateLimitResponse {
  headers: Headers
  response: NextResponse | null
}

const requestMap = new Map<string, RateLimitRecord>()

function getClientIdentifier(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? request.headers.get('x-real-ip')
    ?? 'anonymous'
}

function getRateLimitKey(request: NextRequest): string {
  const pathname = request.nextUrl?.pathname ?? new URL(request.url).pathname
  return `${getClientIdentifier(request)}:${pathname}`
}

export function rateLimit(
  request: NextRequest,
  options: RateLimitOptions,
  key = getRateLimitKey(request)
): RateLimitResult {
  const now = Date.now()
  let record = requestMap.get(key)

  if (!record || record.resetTime <= now) {
    record = { count: 0, resetTime: now + options.windowMs }
    requestMap.set(key, record)
  }

  record.count += 1

  if (record.count > options.max) {
    return {
      success: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((record.resetTime - now) / 1_000)),
    }
  }

  return {
    success: true,
    remaining: options.max - record.count,
  }
}

export function createRateLimiter(options: RateLimitOptions) {
  return (request: NextRequest): RateLimitResponse => {
    const key = getRateLimitKey(request)
    const result = rateLimit(request, options, key)
    const record = requestMap.get(key)!
    const headers = new Headers({
      'X-RateLimit-Limit': options.max.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': new Date(record.resetTime).toISOString(),
    })

    if (result.success) {
      return { headers, response: null }
    }

    headers.set('Retry-After', result.retryAfter!.toString())

    return {
      headers,
      response: NextResponse.json(
        { error: 'Too Many Requests', message: 'Rate limit exceeded' },
        { status: 429, headers }
      ),
    }
  }
}

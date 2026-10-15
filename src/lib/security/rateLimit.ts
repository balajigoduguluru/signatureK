// src/lib/security/rateLimit.ts
import rateLimit from 'express-rate-limit';

// In-memory store for rate limiting (in production, use Redis)
const requestMap = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(options: { windowMs: number; max: number }) {
  const { windowMs, max } = options;

  return function (request: { ip: string; url: string }, response: { status: (code: number) => any; setHeader: (name: string, value: string) => any; send: (body: any) => any; }, next: () => void) {
    const key = `${request.ip}:${request.url}`;
    const now = Date.now();

    let record = requestMap.get(key);
    if (!record || record.resetTime < now) {
      record = { count: 0, resetTime: now + windowMs };
      requestMap.set(key, record);
    }

    record.count++;

    const remaining = Math.max(0, max - record.count);
    const resetTime = new Date(record.resetTime);

    // Set rate limit headers
    response.setHeader('X-RateLimit-Limit', max.toString());
    response.setHeader('X-RateLimit-Remaining', remaining.toString());
    response.setHeader('X-RateLimit-Reset', resetTime.toISOString());

    if (record.count > max) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      response.setHeader('Retry-After', retryAfter.toString());
      return response.status(429).send({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded'
      });
    }

    next();
  };
}

// Wrapper for Next.js middleware
export function createRateLimiter(options: { windowMs: number; max: number }) {
  const limiter = rateLimit(options);

  return async (req: Request, res: Response) => {
    return new Promise((resolve, reject) => {
      limiter(req, res, (err: any) => {
        if (err) return reject(err);
        resolve(true);
      });
    });
  };
}
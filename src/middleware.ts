// src/middleware.ts
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { applySecurityHeaders } from '@/lib/security/headers';
import { createRateLimiter } from '@/lib/security/rateLimit';

// Initialize rate limiters
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 100 // 100 requests per minute
});

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10 // 10 attempts per minute
});

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Apply security headers
  applySecurityHeaders(response.headers);

  // Apply rate limiting based on path
  const path = request.nextUrl.pathname;

  if (path.startsWith('/api/')) {
    if (path.startsWith('/api/auth/')) {
      await authLimiter(request, response);
    } else {
      await apiLimiter(request, response);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
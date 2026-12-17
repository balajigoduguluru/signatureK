import { NextResponse, type NextRequest } from 'next/server';

import { verifyEdgeAccessToken } from '@/lib/auth/edgeSession';
import {
  evaluateRouteAccess,
  hasRole,
  normalizeRole,
} from '@/lib/auth/rbac';
import { applySecurityHeaders } from '@/lib/security/headers';
import { createRateLimiter } from '@/lib/security/rateLimit';
import { updateSession } from '@/lib/supabase/middleware';

const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 120 });
const authLimiter = createRateLimiter({ windowMs: 60_000, max: 10 });
const quoteLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
const enquiryLimiter = createRateLimiter({ windowMs: 60_000, max: 15 });

const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9._:-]{8,128}$/;

function getOrCreateRequestId(request: NextRequest): string {
  const incoming = request.headers.get('x-request-id')?.trim();
  if (incoming && SAFE_REQUEST_ID_REGEX.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

function selectEdgeLimiter(path: string) {
  if (path.startsWith('/api/auth/')) return authLimiter;
  if (path.startsWith('/api/quotes') || path.startsWith('/api/pricing')) {
    return quoteLimiter;
  }
  if (path.startsWith('/api/enquiries')) return enquiryLimiter;
  return apiLimiter;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isAdminPath = path.startsWith('/admin');
  const isPortalProtectedPath =
    path.startsWith('/portal') && path !== '/portal/login';
  const isLoginPage = path === '/portal/login';
  const requestId = getOrCreateRequestId(request);

  // Propagate X-Request-ID downstream to Route Handlers & Server Actions
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-request-id', requestId);

  if (path.startsWith('/api/')) {
    const limit = selectEdgeLimiter(path);
    const { headers: rateHeaders, response: rateLimitedResponse } =
      limit(request);

    if (rateLimitedResponse) {
      rateLimitedResponse.headers.set('X-Request-ID', requestId);
      applySecurityHeaders(rateLimitedResponse.headers);
      return rateLimitedResponse;
    }

    // Fast-fail RBAC in Edge when sk_access_token is verified
    const edgeSession = await verifyEdgeAccessToken(request);
    if (edgeSession) {
      const access = evaluateRouteAccess(path, request.method, {
        role: edgeSession.role,
      });
      if (!access.allowed) {
        const forbidden = NextResponse.json(
          {
            success: false,
            error: 'Permission denied',
            requestId,
          },
          { status: 403 }
        );
        forbidden.headers.set('X-Request-ID', requestId);
        rateHeaders.forEach((value, name) => forbidden.headers.set(name, value));
        applySecurityHeaders(forbidden.headers);
        return forbidden;
      }
    }

    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set('X-Request-ID', requestId);
    rateHeaders.forEach((value, name) => response.headers.set(name, value));
    applySecurityHeaders(response.headers);
    return response;
  }

  // Validate (and refresh) the Supabase session or HttpOnly sk_access_token
  const [{ supabaseResponse, user: supabaseUser }, edgeSession] =
    await Promise.all([updateSession(request), verifyEdgeAccessToken(request)]);

  const hasSession = Boolean(supabaseUser || edgeSession);
  const resolvedRole = normalizeRole(
    edgeSession?.role ??
      (supabaseUser?.app_metadata?.role as string | undefined) ??
      (supabaseUser?.user_metadata?.role as string | undefined)
  );

  supabaseResponse.headers.set('X-Request-ID', requestId);
  applySecurityHeaders(supabaseResponse.headers);

  if ((isAdminPath || isPortalProtectedPath) && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/portal/login';
    url.search = '';
    const response = NextResponse.redirect(url);
    response.headers.set('X-Request-ID', requestId);
    applySecurityHeaders(response.headers);
    return response;
  }

  if (isAdminPath && resolvedRole) {
    const access = evaluateRouteAccess(path, request.method, {
      role: resolvedRole,
    });
    if (!access.allowed) {
      const url = request.nextUrl.clone();
      url.pathname = hasRole(resolvedRole, 'admin') ? '/admin' : '/portal';
      url.search = '';
      const response = NextResponse.redirect(url);
      response.headers.set('X-Request-ID', requestId);
      applySecurityHeaders(response.headers);
      return response;
    }
  }

  if (isLoginPage && hasSession) {
    const url = request.nextUrl.clone();
    url.pathname =
      resolvedRole && hasRole(resolvedRole, 'admin') ? '/admin' : '/portal';
    url.search = '';
    const response = NextResponse.redirect(url);
    response.headers.set('X-Request-ID', requestId);
    applySecurityHeaders(response.headers);
    return response;
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*', '/api/:path*'],
};

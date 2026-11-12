import { NextResponse, type NextRequest } from 'next/server'

import { applySecurityHeaders } from '@/lib/security/headers'
import { createRateLimiter } from '@/lib/security/rateLimit'
import { updateSession } from '@/lib/supabase/middleware'

const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 100 })
const authLimiter = createRateLimiter({ windowMs: 60_000, max: 10 })

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname
  const isAdminPath = path.startsWith('/admin')
  const isLoginPage = path === '/portal/login'

  // Validate (and refresh) the real Supabase session from the request cookies.
  const { supabaseResponse, user } = await updateSession(request)
  applySecurityHeaders(supabaseResponse.headers)

  if (isAdminPath && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/portal/login'
    url.search = ''
    const response = NextResponse.redirect(url)
    applySecurityHeaders(response.headers)
    return response
  }

  if (isLoginPage && user) {
    const url = request.nextUrl.clone()
    // Role-based redirect handled by login action; here just go to /portal
    url.pathname = '/portal'
    url.search = ''
    const response = NextResponse.redirect(url)
    applySecurityHeaders(response.headers)
    return response
  }

  if (path.startsWith('/api/')) {
    const limit = path.startsWith('/api/auth/') ? authLimiter : apiLimiter
    const { headers, response } = limit(request)
    headers.forEach((value, name) => supabaseResponse.headers.set(name, value))

    if (response) {
      applySecurityHeaders(response.headers)
      return response
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/portal/login',
    '/api/:path*',
  ],
}

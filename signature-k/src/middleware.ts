import { NextResponse, type NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  const isAdminPath = request.nextUrl.pathname.startsWith('/admin')
  const isLoginPage = request.nextUrl.pathname === '/portal/login'

  // Validate (and refresh) the real Supabase session from the request cookies.
  const { supabaseResponse, user } = await updateSession(request)

  // 1. Protect admin routes — unauthenticated users are sent to the portal login.
  if (isAdminPath && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/portal/login'
    url.search = ''
    return NextResponse.redirect(url)
  }

  // 2. Redirect authenticated users away from the portal login page.
  if (isLoginPage && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    url.search = ''
    return NextResponse.redirect(url)
  }

  // Carry refreshed session cookies set by updateSession.
  return supabaseResponse
}

export const config = {
  // Only run the proxy on routes that require an auth decision.
  matcher: ['/admin/:path*', '/portal/login'],
}

import { NextRequest, NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = request.nextUrl;
    const code = searchParams.get('code');
    const origin = request.nextUrl.origin;

    if (!code) {
      const redirectUrl = new URL('/portal/login', origin);
      redirectUrl.searchParams.set('error', 'missing_code');
      redirectUrl.searchParams.set(
        'error_description',
        'Authorization code is missing from the callback'
      );
      return NextResponse.redirect(redirectUrl);
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const redirectUrl = new URL('/portal/login', origin);
      redirectUrl.searchParams.set('error', 'auth_error');
      redirectUrl.searchParams.set(
        'error_description',
        error.message || 'Failed to verify authentication'
      );
      return NextResponse.redirect(redirectUrl);
    }

    // Successful authentication — redirect to the admin dashboard
    return NextResponse.redirect(new URL('/admin', origin));
  } catch {
    const origin = request.nextUrl.origin;
    const redirectUrl = new URL('/portal/login', origin);
    redirectUrl.searchParams.set('error', 'unexpected_error');
    redirectUrl.searchParams.set(
      'error_description',
      'An unexpected error occurred during authentication'
    );
    return NextResponse.redirect(redirectUrl);
  }
}

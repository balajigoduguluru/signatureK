import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  issueSessionPair,
  setSessionCookiesOnResponse,
} from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export const GET = withApiHandler(
  async (request: NextRequest): Promise<NextResponse> => {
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
      const { error, data } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        const redirectUrl = new URL('/portal/login', origin);
        redirectUrl.searchParams.set('error', 'auth_error');
        redirectUrl.searchParams.set(
          'error_description',
          error.message || 'Failed to verify authentication'
        );
        return NextResponse.redirect(redirectUrl);
      }

      const userId = data.user?.id;
      let role = 'customer';
      let email = data.user?.email ?? '';

      if (userId) {
        const { data: profile } = await supabase
          .from('users')
          .select('role, email')
          .eq('id', userId)
          .single();

        role = profile?.role ?? 'client';
        email = profile?.email ?? email;

        const targetPath =
          role === 'admin' || role === 'superadmin' ? '/admin' : '/portal';
        const response = NextResponse.redirect(new URL(targetPath, origin));
        const sessionPair = await issueSessionPair({ userId, role, email });
        setSessionCookiesOnResponse(response, sessionPair);
        return response;
      }

      return NextResponse.redirect(new URL('/portal', origin));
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
  },
  { rateLimit: 'auth', routeName: 'auth.callback' }
);

import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  issueSessionPair,
  setSessionCookiesOnResponse,
} from '@/lib/auth/session';
import { logger } from '@/lib/observability/logger';
import { createClient } from '@/lib/supabase/server';
import { AuthenticationError } from '@/lib/utils/errors';
import { loginSchema, validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const body = await request.json();
    const { email, password } = validateBody(loginSchema, body);

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      logger.warn({ event: 'auth.login_failed' }, 'Invalid login attempt');
      throw new AuthenticationError('Invalid email or password.');
    }

    const { data: profile } = await supabase
      .from('users')
      .select('id, email, name, role')
      .eq('id', data.user.id)
      .single();

    const role = profile?.role ?? 'customer';
    const sessionPair = await issueSessionPair({
      userId: data.user.id,
      role,
      email: profile?.email ?? data.user.email ?? email,
    });

    const response = NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: data.user.id,
            email: profile?.email ?? data.user.email ?? email,
            name: profile?.name ?? '',
            role,
          },
          expiresIn: sessionPair.expiresIn,
        },
        error: null,
      },
      { status: 200 }
    );

    setSessionCookiesOnResponse(response, sessionPair);
    return response;
  },
  { rateLimit: 'auth', routeName: 'auth.login' }
);

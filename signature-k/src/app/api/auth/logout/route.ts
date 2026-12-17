import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  clearSessionCookiesOnResponse,
  REFRESH_COOKIE_NAME,
  revokeByRefreshToken,
} from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const rawRefreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    await revokeByRefreshToken(rawRefreshToken);

    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Proceed even if Supabase signOut is unavailable in stateless test environments
    }

    const response = NextResponse.json(
      { success: true, data: { signedOut: true }, error: null },
      { status: 200 }
    );
    clearSessionCookiesOnResponse(response);
    return response;
  },
  { rateLimit: 'auth', routeName: 'auth.logout' }
);

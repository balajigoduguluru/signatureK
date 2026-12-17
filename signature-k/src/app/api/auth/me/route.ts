import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { AuthenticationError } from '@/lib/utils/errors';
import type { ApiResponse } from '@/types/api';
import type { User } from '@/types/database';

type MeResponseData = {
  user: User;
};

export const GET = withApiHandler(
  async (
    request: NextRequest
  ): Promise<NextResponse<ApiResponse<MeResponseData>>> => {
    const actor = await requireAuthenticatedActor(request);
    const supabase = await createClient();

    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', actor.id)
      .single();

    if (profileError || !userProfile) {
      throw new AuthenticationError(
        'User profile not found. Please contact support.'
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: { user: userProfile as User },
        error: null,
      },
      { status: 200 }
    );
  },
  { rateLimit: 'auth', routeName: 'auth.me' }
);

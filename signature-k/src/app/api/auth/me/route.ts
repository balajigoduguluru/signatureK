import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError } from '@/lib/utils/errors';
import type { ApiResponse } from '@/types/api';
import type { User } from '@/types/database';

type MeResponseData = {
  user: User;
};

export async function GET(): Promise<
  NextResponse<ApiResponse<MeResponseData>>
> {
  try {
    const supabase = await createClient();

    // getUser() validates the token server-side (not just decoding the JWT)
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      throw new AuthenticationError('Not authenticated');
    }

    // Fetch full user profile from public.users table
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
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
  } catch (error: unknown) {
    return handleApiError(error);
  }
}

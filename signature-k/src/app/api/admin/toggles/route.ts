import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError } from '@/lib/utils/errors';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from('feature_toggles').select('*');
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json(); // { id, is_enabled }
    const { data, error } = await supabase.from('feature_toggles').update({ is_enabled: body.is_enabled }).eq('id', body.id).select().single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

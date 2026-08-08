import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, NotFoundError } from '@/lib/utils/errors';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { data, error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id).select().single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

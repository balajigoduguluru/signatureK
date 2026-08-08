import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, NotFoundError } from '@/lib/utils/errors';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { data, error } = await supabase.from('orders').select('*').eq('id', id).eq('photographer_id', user.id).single();
    if (error || !data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

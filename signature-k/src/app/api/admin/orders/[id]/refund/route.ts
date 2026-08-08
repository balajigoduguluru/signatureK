import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError, NotFoundError } from '@/lib/utils/errors';
import { refundActionSchema, validateBody } from '@/lib/utils/validation';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const validated = validateBody(refundActionSchema, body);

    const { data: requestRecord, error: fetchError } = await supabase.from('refund_requests').select('*').eq('order_id', id).eq('status', 'pending').single();
    if (fetchError || !requestRecord) throw new NotFoundError('Pending refund request not found');

    const { data, error } = await supabase.from('refund_requests').update({
      status: validated.status,
      admin_note: validated.admin_note,
    }).eq('id', requestRecord.id).select().single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

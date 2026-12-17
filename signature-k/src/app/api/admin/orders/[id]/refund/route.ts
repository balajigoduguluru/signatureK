import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { refundActionSchema, validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(refundActionSchema, body);

    const { data: requestRecord, error: fetchError } = await supabase
      .from('refund_requests')
      .select('*')
      .eq('order_id', id)
      .eq('status', 'pending')
      .single();
    if (fetchError || !requestRecord) {
      throw new NotFoundError('Pending refund request not found');
    }

    const { data, error } = await supabase
      .from('refund_requests')
      .update({
        status: validated.status,
        admin_note: validated.admin_note,
      })
      .eq('id', requestRecord.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.orders.refund' }
);

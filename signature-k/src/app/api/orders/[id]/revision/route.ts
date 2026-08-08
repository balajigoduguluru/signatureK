import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, NotFoundError } from '@/lib/utils/errors';
import { z } from 'zod';
import { validateBody } from '@/lib/utils/validation';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const body = await request.json();
    const validated = validateBody(z.object({ message: z.string().min(1) }), body);

    const { data: order, error: orderError } = await supabase.from('orders').select('*').eq('id', id).eq('photographer_id', user.id).single();
    if (orderError || !order) throw new NotFoundError('Order not found');

    if (order.revisions_used >= order.revisions_included) {
      throw new Error('Revision limit exceeded. Please contact support.');
    }

    const { data, error } = await supabase.from('orders').update({
      status: 'revision_requested',
      notes: (order.notes ? order.notes + '\n\n' : '') + 'Revision: ' + validated.message,
      revisions_used: order.revisions_used + 1,
      updated_at: new Date().toISOString()
    }).eq('id', id).select().single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

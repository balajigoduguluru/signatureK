import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError, ValidationError } from '@/lib/utils/errors';
import { validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    const actor = await requireAuthenticatedActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(
      z.object({ message: z.string().min(1) }),
      body
    );

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .eq('photographer_id', actor.id)
      .single();
    if (orderError || !order) throw new NotFoundError('Order not found');

    if (order.revisions_used >= order.revisions_included) {
      throw new ValidationError(
        'Revision limit exceeded. Please contact support.'
      );
    }

    const { data, error } = await supabase
      .from('orders')
      .update({
        status: 'revision_requested',
        notes:
          (order.notes ? order.notes + '\n\n' : '') +
          'Revision: ' +
          validated.message,
        revisions_used: order.revisions_used + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'orders.revision' }
);

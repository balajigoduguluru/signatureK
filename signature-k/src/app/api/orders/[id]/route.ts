import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';

export const GET = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    const actor = await requireAuthenticatedActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .eq('photographer_id', actor.id)
      .single();
    if (error || !data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  },
  { routeName: 'orders.detail' }
);

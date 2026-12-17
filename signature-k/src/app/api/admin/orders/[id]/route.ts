import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { updateOrderSchema, validateBody } from '@/lib/utils/validation';

export const GET = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('orders')
      .select('*, users!inner(name, email)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.orders.detail' }
);

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(updateOrderSchema, body);

    const { data, error } = await supabase
      .from('orders')
      .update({
        ...validated,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.orders.update' }
);

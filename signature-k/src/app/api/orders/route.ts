import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError } from '@/lib/utils/errors';
import { createOrderSchema, validateBody } from '@/lib/utils/validation';
import { generateOrderCode } from '@/lib/utils/order-code';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const body = await request.json();
    const validated = validateBody(createOrderSchema, body);

    // Get last order code
    const { data: lastOrder } = await supabase.from('orders').select('order_code').order('created_at', { ascending: false }).limit(1).single();
    const orderCode = generateOrderCode(lastOrder?.order_code || null);

    const { data, error } = await supabase.from('orders').insert({
      order_code: orderCode,
      photographer_id: user.id,
      status: 'awaiting_design',
      revisions_included: validated.design_tier === 'premium' ? 12 : validated.design_tier === 'standard' ? 8 : 5,
      ...validated
    }).select().single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase.from('orders').select('*').eq('photographer_id', user.id).order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

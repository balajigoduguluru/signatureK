import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError, NotFoundError } from '@/lib/utils/errors';
import { updateOrderSchema, validateBody } from '@/lib/utils/validation';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const { data, error } = await supabase
      .from('orders')
      .select('*, users!inner(name, email)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();

    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const validated = validateBody(updateOrderSchema, body);

    const { data, error } = await supabase.from('orders').update({
      ...validated,
      updated_at: new Date().toISOString()
    }).eq('id', id).select().single();

    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError('Order not found');

    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

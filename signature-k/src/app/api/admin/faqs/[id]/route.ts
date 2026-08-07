import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError, NotFoundError } from '@/lib/utils/errors';
import { z } from 'zod';
import { validateBody } from '@/lib/utils/validation';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const schema = z.object({ question: z.string().min(1).optional(), answer: z.string().min(1).optional(), display_order: z.number().int().optional().nullable(), is_published: z.boolean().optional() });
    const validated = validateBody(schema, body);

    const { data, error } = await supabase.from('faqs').update(validated).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const { error } = await supabase.from('faqs').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data: { message: 'Deleted successfully' } });
  } catch (err) {
    return handleApiError(err);
  }
}

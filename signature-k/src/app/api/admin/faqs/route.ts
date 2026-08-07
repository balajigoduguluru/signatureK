import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError } from '@/lib/utils/errors';
import { z } from 'zod';
import { validateBody } from '@/lib/utils/validation';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const { data, error } = await supabase.from('faqs').select('*').order('display_order', { ascending: true, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const schema = z.object({ question: z.string().min(1), answer: z.string().min(1), display_order: z.number().int().optional().nullable(), is_published: z.boolean().optional() });
    const validated = validateBody(schema, body);

    const { data, error } = await supabase.from('faqs').insert(validated).select().single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

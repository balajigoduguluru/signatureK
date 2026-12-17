import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { validateBody } from '@/lib/utils/validation';

const createFaqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
  display_order: z.number().int().optional().nullable(),
  is_published: z.boolean().optional(),
});

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('faqs')
      .select('*')
      .order('display_order', { ascending: true, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.faqs.list' }
);

export const POST = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(createFaqSchema, body);

    const { data, error } = await supabase
      .from('faqs')
      .insert(validated)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { status: 201 });
  },
  { routeName: 'admin.faqs.create' }
);

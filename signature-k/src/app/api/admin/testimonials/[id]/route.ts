import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { validateBody } from '@/lib/utils/validation';
import { testimonialSchema } from '@/schemas';

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(testimonialSchema.partial(), body);
    const { data, error } = await supabase
      .from('testimonials')
      .update(validated)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.testimonials.update' }
);

export const DELETE = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const { error } = await supabase
      .from('testimonials')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return NextResponse.json({
      success: true,
      data: { message: 'Deleted successfully' },
    });
  },
  { routeName: 'admin.testimonials.delete' }
);

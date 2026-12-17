import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { invalidatePricingCache } from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { updatePricingSchema, validateBody } from '@/lib/utils/validation';

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(updatePricingSchema, body);

    const { data, error } = await supabase
      .from('pricing')
      .update(validated)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();

    await invalidatePricingCache();
    return NextResponse.json({ success: true, data });
  },
  { rateLimit: 'quote', routeName: 'admin.pricing.update' }
);

export const DELETE = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const { error } = await supabase.from('pricing').delete().eq('id', id);
    if (error) throw new Error(error.message);

    await invalidatePricingCache();
    return NextResponse.json({
      success: true,
      data: { message: 'Deleted successfully' },
    });
  },
  { rateLimit: 'quote', routeName: 'admin.pricing.delete' }
);

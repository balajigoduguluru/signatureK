import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { invalidatePricingCache } from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import { createPricingSchema, validateBody } from '@/lib/utils/validation';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('pricing')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { rateLimit: 'quote', routeName: 'admin.pricing.list' }
);

export const POST = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(createPricingSchema, body);

    const { data, error } = await supabase
      .from('pricing')
      .insert(validated)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await invalidatePricingCache();
    return NextResponse.json({ success: true, data }, { status: 201 });
  },
  { rateLimit: 'quote', routeName: 'admin.pricing.create' }
);

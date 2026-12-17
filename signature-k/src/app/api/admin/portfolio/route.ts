import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { invalidatePortfolioCache } from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import { validateBody } from '@/lib/utils/validation';
import { portfolioSchema } from '@/schemas';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('portfolio')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.portfolio.list' }
);

export const POST = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(portfolioSchema, body);
    const { data, error } = await supabase
      .from('portfolio')
      .insert(validated)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await invalidatePortfolioCache();
    return NextResponse.json({ success: true, data }, { status: 201 });
  },
  { routeName: 'admin.portfolio.create' }
);

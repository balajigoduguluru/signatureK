import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { invalidatePortfolioCache } from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { validateBody } from '@/lib/utils/validation';
import { portfolioSchema } from '@/schemas';

export const PATCH = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(portfolioSchema.partial(), body);
    const { data, error } = await supabase
      .from('portfolio')
      .update(validated)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();

    await invalidatePortfolioCache();
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.portfolio.update' }
);

export const DELETE = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    await requireAdminActor(request);
    const supabase = await createClient();

    const { error } = await supabase.from('portfolio').delete().eq('id', id);
    if (error) throw new Error(error.message);

    await invalidatePortfolioCache();
    return NextResponse.json({
      success: true,
      data: { message: 'Deleted successfully' },
    });
  },
  { routeName: 'admin.portfolio.delete' }
);

import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAdminActor } from '@/lib/auth/serverAuth';
import { createClient } from '@/lib/supabase/server';
import { validateBody } from '@/lib/utils/validation';
import { blogPostSchema } from '@/schemas';

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'admin.blog_posts.list' }
);

export const POST = withApiHandler(
  async (request: NextRequest) => {
    await requireAdminActor(request);
    const supabase = await createClient();

    const body = await request.json();
    const validated = validateBody(blogPostSchema, body);
    const { data, error } = await supabase
      .from('blog_posts')
      .insert(validated)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { status: 201 });
  },
  { routeName: 'admin.blog_posts.create' }
);

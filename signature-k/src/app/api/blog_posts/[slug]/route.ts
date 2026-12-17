import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';

export const GET = withApiHandler<{ slug: string }>(
  async (_request: NextRequest, { params }) => {
    const { slug } = await params;
    let supabase;
    try {
      supabase = await createClient();
    } catch (err) {
      if (err instanceof Error && err.name === 'SupabaseConfigError') {
        throw new NotFoundError('Post not found');
      }
      throw err;
    }
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .single();
    if (error || !data) throw new NotFoundError('Post not found');
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'blog_posts.detail' }
);
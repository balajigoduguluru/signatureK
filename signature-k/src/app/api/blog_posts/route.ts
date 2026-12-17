import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { createClient } from '@/lib/supabase/server';

export const GET = withApiHandler(
  async () => {
    let supabase;
    try {
      supabase = await createClient();
    } catch (err) {
      if (err instanceof Error && err.name === 'SupabaseConfigError') {
        return NextResponse.json({ success: true, data: [] });
      }
      throw err;
    }
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'blog_posts.list' }
);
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
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  },
  { routeName: 'testimonials.list' }
);
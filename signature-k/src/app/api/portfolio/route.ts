import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  applyCacheHeaders,
  getCachedPublicPortfolio,
} from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import type { ApiResponse } from '@/types/api';

export const GET = withApiHandler(
  async (): Promise<NextResponse<ApiResponse<unknown>>> => {
    const cacheResult = await getCachedPublicPortfolio(async () => {
      let supabase;
      try {
        supabase = await createClient();
      } catch (err) {
        if (err instanceof Error && err.name === 'SupabaseConfigError') {
          return [];
        }
        throw err;
      }
      const { data, error } = await supabase
        .from('portfolio')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    });

    const response = NextResponse.json({
      success: true,
      data: cacheResult.data,
      error: null,
    });
    applyCacheHeaders(response.headers, cacheResult, 60);
    return response;
  },
  { routeName: 'portfolio.list' }
);

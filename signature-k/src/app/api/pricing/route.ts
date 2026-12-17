import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  applyCacheHeaders,
  getCachedActivePricingMatrix,
} from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';

export const GET = withApiHandler(
  async () => {
    const cacheResult = await getCachedActivePricingMatrix(async () => {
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
        .from('pricing')
        .select('*')
        .eq('is_active', true)
        .order('rate', { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    });

    const response = NextResponse.json({
      success: true,
      data: cacheResult.data,
    });
    applyCacheHeaders(response.headers, cacheResult, 60);
    return response;
  },
  { rateLimit: 'quote', routeName: 'pricing.list' }
);

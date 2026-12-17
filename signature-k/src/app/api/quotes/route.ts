import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import {
  applyCacheHeaders,
  getCachedActivePricingMatrix,
} from '@/lib/cache/redisCache';
import { createClient } from '@/lib/supabase/server';
import { NotFoundError } from '@/lib/utils/errors';
import { quoteCalculationSchema, validateBody } from '@/lib/utils/validation';

const USD_EXCHANGE_RATE = Number(process.env.NEXT_PUBLIC_INR_TO_USD_RATE || 84);

interface CachedPricingRow {
  id: string;
  tier: string;
  collection: string;
  finish: string;
  size: string;
  rate: number;
  is_active: boolean;
}

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const body = await request.json();
    const input = validateBody(quoteCalculationSchema, body);

    const cacheResult = await getCachedActivePricingMatrix<CachedPricingRow[]>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('pricing')
          .select('id, tier, collection, finish, size, rate, is_active')
          .eq('is_active', true)
          .order('rate', { ascending: true });

        if (error) {
          throw new Error(error.message);
        }
        return (data ?? []) as CachedPricingRow[];
      }
    );

    const tierPricing = cacheResult.data.find(
      (row) =>
        row.is_active &&
        row.tier === input.tier &&
        row.collection === input.collection &&
        row.finish === input.finish &&
        row.size === input.size
    );

    if (!tierPricing) {
      throw new NotFoundError(
        'No active pricing rate found for the selected configuration'
      );
    }

    const rateInr = Number(tierPricing.rate);
    const totalInr = rateInr * input.sheet_count;
    const totalUsd = Number((totalInr / USD_EXCHANGE_RATE).toFixed(2));

    const response = NextResponse.json({
      success: true,
      data: {
        pricing_id: tierPricing.id,
        tier: tierPricing.tier,
        collection: tierPricing.collection,
        finish: tierPricing.finish,
        size: tierPricing.size,
        sheet_count: input.sheet_count,
        rate_per_sheet_inr: rateInr,
        total_inr: totalInr,
        total_usd: totalUsd,
        currency: input.currency,
      },
      error: null,
    });
    applyCacheHeaders(response.headers, cacheResult, 60);
    return response;
  },
  { rateLimit: 'quote', routeName: 'quotes.calculate' }
);

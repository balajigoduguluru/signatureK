import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { logger } from '@/lib/observability/logger';
import {
  createSupabaseWebhookStore,
  parseStripeWebhook,
  processNormalizedWebhook,
  verifyStripeSignature,
} from '@/lib/payments/webhooks';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthenticationError, ValidationError } from '@/lib/utils/errors';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!secret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
    }

    const rawBody = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!verifyStripeSignature(rawBody, signature, secret)) {
      logger.warn(
        { event: 'webhook.invalid_signature', provider: 'stripe' },
        'Rejected Stripe webhook due to invalid signature or stale timestamp'
      );
      throw new AuthenticationError('Invalid Stripe webhook signature');
    }

    let normalized;
    try {
      normalized = parseStripeWebhook(rawBody);
    } catch {
      throw new ValidationError('Invalid Stripe JSON payload');
    }

    const store = createSupabaseWebhookStore(createAdminClient());
    const outcome = await processNormalizedWebhook(store, normalized);

    return NextResponse.json({ success: true, data: outcome }, { status: 200 });
  },
  { checkCsrf: false, rateLimit: 'api', routeName: 'webhooks.stripe' }
);

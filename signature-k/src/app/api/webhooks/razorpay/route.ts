import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { logger } from '@/lib/observability/logger';
import {
  createSupabaseWebhookStore,
  parseRazorpayWebhook,
  processNormalizedWebhook,
  verifyRazorpaySignature,
} from '@/lib/payments/webhooks';
import { createAdminClient } from '@/lib/supabase/admin';
import { AuthenticationError, ValidationError } from '@/lib/utils/errors';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!secret) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured');
    }

    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!verifyRazorpaySignature(rawBody, signature, secret)) {
      logger.warn(
        { event: 'webhook.invalid_signature', provider: 'razorpay' },
        'Rejected Razorpay webhook due to invalid signature'
      );
      throw new AuthenticationError('Invalid Razorpay webhook signature');
    }

    let normalized;
    try {
      normalized = parseRazorpayWebhook(rawBody, request.headers);
    } catch {
      throw new ValidationError('Invalid Razorpay JSON payload');
    }

    const store = createSupabaseWebhookStore(createAdminClient());
    const outcome = await processNormalizedWebhook(store, normalized);

    return NextResponse.json({ success: true, data: outcome }, { status: 200 });
  },
  { checkCsrf: false, rateLimit: 'api', routeName: 'webhooks.razorpay' }
);

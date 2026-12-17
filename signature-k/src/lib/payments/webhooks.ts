import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/lib/observability/logger';
import type { Order, PaymentProvider, PaymentStatus } from '@/types/database';
import type { OrderStatus } from '@/types/enums';

export type WebhookIntent =
  | 'payment_succeeded'
  | 'payment_failed'
  | 'refund_processed'
  | 'ignored';

export interface NormalizedWebhookEvent {
  provider: PaymentProvider;
  eventId: string;
  eventType: string;
  intent: WebhookIntent;
  payloadHash: string;
  orderId?: string;
  orderCode?: string;
  paymentReference?: string;
  amount: number;
  currency: string;
  isPartialPayment?: boolean;
}

export interface WebhookEventRecord {
  id: string;
  provider: PaymentProvider;
  event_id: string;
  event_type: string;
  payload_hash: string;
  status: 'processing' | 'processed' | 'ignored' | 'failed';
  order_id: string | null;
  error_message?: string | null;
}

export interface WebhookStoreAdapter {
  claimEvent(input: {
    provider: PaymentProvider;
    eventId: string;
    eventType: string;
    payloadHash: string;
  }): Promise<{
    claimed: boolean;
    record: WebhookEventRecord;
    duplicateStatus?: 'processed' | 'ignored' | 'processing';
  }>;
  findOrder(params: { orderId?: string; orderCode?: string }): Promise<Order | null>;
  applyAtomicOrderUpdate(params: {
    webhookId: string;
    order: Order;
    provider: PaymentProvider;
    paymentReference?: string;
    amount: number;
    paymentStatus: PaymentStatus;
    nextOrderStatus: OrderStatus | null;
    auditDetails: Record<string, unknown>;
  }): Promise<Order>;
  markEventStatus(
    webhookId: string,
    status: 'processed' | 'ignored' | 'failed',
    options?: { orderId?: string; errorMessage?: string }
  ): Promise<void>;
  notifyClient?(params: {
    userId: string;
    title: string;
    message: string;
  }): Promise<void>;
}

export interface ProcessWebhookOutcome {
  ok: boolean;
  duplicate: boolean;
  status: 'processed' | 'ignored' | 'already_processed' | 'in_progress' | 'unmatched_order';
  eventId: string;
  eventType: string;
  orderId?: string;
  paymentStatus?: PaymentStatus;
  orderStatus?: OrderStatus;
}

function sha256Hex(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}

export function verifyRazorpaySignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined
): boolean {
  if (!rawBody || !signatureHeader || !secret) return false;
  const trimmedSig = signatureHeader.trim();
  if (!/^[0-9a-f]{64}$/i.test(trimmedSig)) return false;

  const expectedHex = createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(trimmedSig, 'hex');
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}

export function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1_000)
): boolean {
  if (!rawBody || !signatureHeader || !secret) return false;

  const parts = signatureHeader.split(',').map((part) => part.trim());
  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex);
    const val = part.slice(eqIndex + 1);
    if (key === 't') {
      const parsed = Number(val);
      if (Number.isInteger(parsed) && parsed > 0) {
        timestamp = parsed;
      }
    } else if (key === 'v1' && /^[0-9a-f]{64}$/i.test(val)) {
      v1Signatures.push(val);
    }
  }

  if (timestamp === null || v1Signatures.length === 0) return false;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedHex = createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  return v1Signatures.some((sig) => {
    const providedBuf = Buffer.from(sig, 'hex');
    return (
      providedBuf.length === expectedBuf.length &&
      timingSafeEqual(expectedBuf, providedBuf)
    );
  });
}

export function parseRazorpayWebhook(
  rawBody: string,
  headers?: Headers | null
): NormalizedWebhookEvent {
  const payload = JSON.parse(rawBody) as {
    event?: string;
    created_at?: number;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          amount?: number;
          currency?: string;
          notes?: Record<string, string | undefined>;
          order_id?: string;
        };
      };
      order?: {
        entity?: {
          id?: string;
          amount?: number;
          currency?: string;
          notes?: Record<string, string | undefined>;
        };
      };
      refund?: {
        entity?: {
          id?: string;
          amount?: number;
          payment_id?: string;
          notes?: Record<string, string | undefined>;
        };
      };
    };
  };

  const eventType = payload.event ?? 'unknown';
  const paymentEntity = payload.payload?.payment?.entity;
  const orderEntity = payload.payload?.order?.entity;
  const refundEntity = payload.payload?.refund?.entity;

  const notes =
    paymentEntity?.notes ?? orderEntity?.notes ?? refundEntity?.notes ?? {};

  const entityId =
    refundEntity?.id ?? paymentEntity?.id ?? orderEntity?.id ?? sha256Hex(rawBody);
  const eventId =
    headers?.get('x-razorpay-event-id')?.trim() ||
    `rzp:${eventType}:${entityId}`;

  const rawAmount =
    refundEntity?.amount ?? paymentEntity?.amount ?? orderEntity?.amount ?? 0;

  let intent: WebhookIntent = 'ignored';
  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    intent = 'payment_succeeded';
  } else if (eventType === 'payment.failed') {
    intent = 'payment_failed';
  } else if (eventType === 'refund.processed') {
    intent = 'refund_processed';
  }

  return {
    provider: 'razorpay',
    eventId,
    eventType,
    intent,
    payloadHash: sha256Hex(rawBody),
    orderId: notes.order_id,
    orderCode: notes.order_code,
    paymentReference:
      refundEntity?.payment_id ?? paymentEntity?.id ?? orderEntity?.id,
    amount: Number((rawAmount / 100).toFixed(2)),
    currency: (paymentEntity?.currency ?? orderEntity?.currency ?? 'INR').toUpperCase(),
    isPartialPayment: notes.payment_type === 'advance',
  };
}

export function parseStripeWebhook(rawBody: string): NormalizedWebhookEvent {
  const payload = JSON.parse(rawBody) as {
    id?: string;
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_intent?: string;
        payment_status?: string;
        amount_total?: number;
        amount_received?: number;
        amount_refunded?: number;
        amount?: number;
        currency?: string;
        client_reference_id?: string;
        metadata?: Record<string, string | undefined>;
      };
    };
  };

  const eventType = payload.type ?? 'unknown';
  const eventId = payload.id ?? `stripe:${eventType}:${sha256Hex(rawBody)}`;
  const obj = payload.data?.object ?? {};
  const metadata = obj.metadata ?? {};

  let intent: WebhookIntent = 'ignored';
  if (eventType === 'checkout.session.completed') {
    intent =
      !obj.payment_status || obj.payment_status === 'paid'
        ? 'payment_succeeded'
        : 'ignored';
  } else if (eventType === 'payment_intent.succeeded') {
    intent = 'payment_succeeded';
  } else if (eventType === 'payment_intent.payment_failed') {
    intent = 'payment_failed';
  } else if (eventType === 'charge.refunded') {
    intent = 'refund_processed';
  }

  const rawAmount =
    obj.amount_refunded ??
    obj.amount_total ??
    obj.amount_received ??
    obj.amount ??
    0;

  return {
    provider: 'stripe',
    eventId,
    eventType,
    intent,
    payloadHash: sha256Hex(rawBody),
    orderId: metadata.order_id,
    orderCode: metadata.order_code ?? obj.client_reference_id,
    paymentReference: obj.payment_intent ?? obj.id,
    amount: Number((rawAmount / 100).toFixed(2)),
    currency: (obj.currency ?? 'USD').toUpperCase(),
    isPartialPayment: metadata.payment_type === 'advance',
  };
}

export function resolveNextOrderStatus(
  currentStatus: OrderStatus,
  paymentStatus: PaymentStatus
): OrderStatus | null {
  if (paymentStatus === 'refunded') {
    return null;
  }

  if (currentStatus === 'awaiting_design') {
    return 'in_design';
  }

  if (
    paymentStatus === 'paid' &&
    (currentStatus === 'review' || currentStatus === 'revision_requested')
  ) {
    return 'approved';
  }

  return null;
}

export function createSupabaseWebhookStore(
  supabase: SupabaseClient
): WebhookStoreAdapter {
  return {
    async claimEvent(input) {
      const { data: inserted, error } = await supabase
        .from('webhook_events')
        .insert({
          provider: input.provider,
          event_id: input.eventId,
          event_type: input.eventType,
          payload_hash: input.payloadHash,
          status: 'processing',
        })
        .select('*')
        .single();

      if (!error && inserted) {
        return {
          claimed: true,
          record: inserted as WebhookEventRecord,
        };
      }

      // Unique violation -> check existing event status for idempotent handling
      const { data: existing, error: fetchError } = await supabase
        .from('webhook_events')
        .select('*')
        .eq('provider', input.provider)
        .eq('event_id', input.eventId)
        .single();

      if (fetchError || !existing) {
        throw new Error(error?.message ?? 'Failed to claim webhook event');
      }

      const rec = existing as WebhookEventRecord;
      if (rec.status === 'failed') {
        const { data: reclaimed, error: reclaimError } = await supabase
          .from('webhook_events')
          .update({ status: 'processing', error_message: null })
          .eq('id', rec.id)
          .eq('status', 'failed')
          .select('*')
          .single();

        if (!reclaimError && reclaimed) {
          return {
            claimed: true,
            record: reclaimed as WebhookEventRecord,
          };
        }
      }

      return {
        claimed: false,
        record: rec,
        duplicateStatus:
          rec.status === 'failed' ? 'processing' : rec.status,
      };
    },

    async findOrder({ orderId, orderCode }) {
      if (orderId) {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .maybeSingle();
        if (data) return data as Order;
      }
      if (orderCode) {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('order_code', orderCode)
          .maybeSingle();
        if (data) return data as Order;
      }
      return null;
    },

    async applyAtomicOrderUpdate(params) {
      const { data, error } = await supabase.rpc(
        'apply_payment_webhook_atomic',
        {
          p_webhook_id: params.webhookId,
          p_order_id: params.order.id,
          p_provider: params.provider,
          p_payment_reference: params.paymentReference ?? null,
          p_amount: params.amount,
          p_payment_status: params.paymentStatus,
          p_next_order_status: params.nextOrderStatus,
          p_audit_details: params.auditDetails,
        }
      );

      if (error || !data) {
        throw new Error(error?.message ?? 'Atomic webhook order update failed');
      }
      return data as Order;
    },

    async markEventStatus(webhookId, status, options) {
      await supabase
        .from('webhook_events')
        .update({
          status,
          order_id: options?.orderId ?? null,
          error_message: options?.errorMessage ?? null,
          processed_at: status === 'failed' ? null : new Date().toISOString(),
        })
        .eq('id', webhookId);
    },

    async notifyClient({ userId, title, message }) {
      await supabase.from('notifications').insert({
        user_id: userId,
        title,
        message,
        type: 'order_update',
      });
    },
  };
}

export async function processNormalizedWebhook(
  store: WebhookStoreAdapter,
  event: NormalizedWebhookEvent
): Promise<ProcessWebhookOutcome> {
  const claim = await store.claimEvent({
    provider: event.provider,
    eventId: event.eventId,
    eventType: event.eventType,
    payloadHash: event.payloadHash,
  });

  if (!claim.claimed) {
    logger.info(
      {
        event: 'webhook.duplicate_skipped',
        provider: event.provider,
        eventId: event.eventId,
        duplicateStatus: claim.duplicateStatus,
      },
      'Duplicate webhook event skipped idempotently'
    );
    return {
      ok: true,
      duplicate: true,
      status:
        claim.duplicateStatus === 'processing'
          ? 'in_progress'
          : 'already_processed',
      eventId: event.eventId,
      eventType: event.eventType,
      orderId: claim.record.order_id ?? undefined,
    };
  }

  const webhookId = claim.record.id;

  try {
    if (event.intent === 'ignored' || event.intent === 'payment_failed') {
      const order =
        event.orderId || event.orderCode
          ? await store.findOrder({
              orderId: event.orderId,
              orderCode: event.orderCode,
            })
          : null;

      await store.markEventStatus(
        webhookId,
        event.intent === 'ignored' ? 'ignored' : 'processed',
        { orderId: order?.id }
      );

      if (event.intent === 'payment_failed' && order && store.notifyClient) {
        await store.notifyClient({
          userId: order.photographer_id,
          title: `Payment unsuccessful for ${order.order_code}`,
          message: `A payment attempt via ${event.provider} did not complete. Please retry from your portal.`,
        });
      }

      return {
        ok: true,
        duplicate: false,
        status: event.intent === 'ignored' ? 'ignored' : 'processed',
        eventId: event.eventId,
        eventType: event.eventType,
        orderId: order?.id,
      };
    }

    const order = await store.findOrder({
      orderId: event.orderId,
      orderCode: event.orderCode,
    });

    if (!order) {
      await store.markEventStatus(webhookId, 'ignored');
      logger.warn(
        {
          event: 'webhook.order_not_found',
          provider: event.provider,
          eventId: event.eventId,
        },
        'Verified webhook did not match an internal order'
      );
      return {
        ok: true,
        duplicate: false,
        status: 'unmatched_order',
        eventId: event.eventId,
        eventType: event.eventType,
      };
    }

    const targetPaymentStatus: PaymentStatus =
      event.intent === 'refund_processed'
        ? 'refunded'
        : event.isPartialPayment
          ? 'partial'
          : 'paid';

    const nextOrderStatus = resolveNextOrderStatus(
      order.status,
      targetPaymentStatus
    );

    const updatedOrder = await store.applyAtomicOrderUpdate({
      webhookId,
      order,
      provider: event.provider,
      paymentReference: event.paymentReference,
      amount: event.amount,
      paymentStatus: targetPaymentStatus,
      nextOrderStatus,
      auditDetails: {
        provider: event.provider,
        event_id: event.eventId,
        event_type: event.eventType,
        currency: event.currency,
        amount: event.amount,
        previous_order_status: order.status,
        next_order_status: nextOrderStatus ?? order.status,
        payment_status: targetPaymentStatus,
      },
    });

    if (store.notifyClient) {
      const title =
        targetPaymentStatus === 'refunded'
          ? `Refund processed for ${updatedOrder.order_code}`
          : `Payment confirmed for ${updatedOrder.order_code}`;
      const message =
        targetPaymentStatus === 'refunded'
          ? `Your refund via ${event.provider} has been processed.`
          : `We received your ${event.currency} ${event.amount.toFixed(2)} payment via ${event.provider}.`;
      await store.notifyClient({
        userId: updatedOrder.photographer_id,
        title,
        message,
      });
    }

    logger.info(
      {
        event: 'webhook.processed',
        provider: event.provider,
        eventId: event.eventId,
        orderId: updatedOrder.id,
        paymentStatus: targetPaymentStatus,
        orderStatus: updatedOrder.status,
      },
      'Webhook processed atomically'
    );

    return {
      ok: true,
      duplicate: false,
      status: 'processed',
      eventId: event.eventId,
      eventType: event.eventType,
      orderId: updatedOrder.id,
      paymentStatus: targetPaymentStatus,
      orderStatus: updatedOrder.status,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    await store.markEventStatus(webhookId, 'failed', { errorMessage: message });
    throw err;
  }
}

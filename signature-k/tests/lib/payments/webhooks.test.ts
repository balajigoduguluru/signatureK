import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  parseRazorpayWebhook,
  parseStripeWebhook,
  processNormalizedWebhook,
  verifyRazorpaySignature,
  verifyStripeSignature,
  type WebhookEventRecord,
  type WebhookStoreAdapter,
} from '@/lib/payments/webhooks';
import type { Order } from '@/types/database';

function createMemoryWebhookStore(initialOrders: Order[]) {
  const events = new Map<string, WebhookEventRecord>();
  const orders = new Map<string, Order>(initialOrders.map((o) => [o.id, { ...o }]));
  const notifications: Array<{ userId: string; title: string; message: string }> = [];
  const auditLogs: Array<Record<string, unknown>> = [];

  const adapter: WebhookStoreAdapter = {
    async claimEvent({ provider, eventId, eventType, payloadHash }) {
      const key = `${provider}:${eventId}`;
      const existing = events.get(key);
      if (existing) {
        if (existing.status === 'failed') {
          existing.status = 'processing';
          existing.error_message = null;
          return { claimed: true, record: existing };
        }
        return {
          claimed: false,
          record: existing,
          duplicateStatus: existing.status,
        };
      }

      const record: WebhookEventRecord = {
        id: `wh-${events.size + 1}`,
        provider,
        event_id: eventId,
        event_type: eventType,
        payload_hash: payloadHash,
        status: 'processing',
        order_id: null,
      };
      events.set(key, record);
      return { claimed: true, record };
    },

    async findOrder({ orderId, orderCode }) {
      if (orderId && orders.has(orderId)) return orders.get(orderId)!;
      if (orderCode) {
        for (const o of orders.values()) {
          if (o.order_code === orderCode) return o;
        }
      }
      return null;
    },

    async applyAtomicOrderUpdate({
      webhookId,
      order,
      provider,
      paymentReference,
      amount,
      paymentStatus,
      nextOrderStatus,
      auditDetails,
    }) {
      const target = orders.get(order.id);
      if (!target) throw new Error('Order not found');

      target.payment_status = paymentStatus;
      target.payment_provider = provider;
      target.payment_reference = paymentReference ?? target.payment_reference ?? null;
      if (paymentStatus !== 'refunded') {
        target.paid_amount = Math.max(target.paid_amount ?? 0, amount);
        target.paid_at = target.paid_at ?? new Date().toISOString();
      }
      if (nextOrderStatus) {
        target.status = nextOrderStatus;
      }

      for (const rec of events.values()) {
        if (rec.id === webhookId) {
          rec.status = 'processed';
          rec.order_id = target.id;
        }
      }
      auditLogs.push(auditDetails);
      return { ...target };
    },

    async markEventStatus(webhookId, status, options) {
      for (const rec of events.values()) {
        if (rec.id === webhookId) {
          rec.status = status;
          rec.order_id = options?.orderId ?? rec.order_id;
          rec.error_message = options?.errorMessage ?? null;
        }
      }
    },

    async notifyClient(payload) {
      notifications.push(payload);
    },
  };

  return { adapter, events, orders, notifications, auditLogs };
}

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '00000000-0000-0000-0000-000000000101',
    order_code: 'SKM1001',
    photographer_id: 'user-1',
    status: 'awaiting_design',
    design_tier: 'premium',
    print_collection: 'Linen',
    finish: 'Matte',
    size_tier: '12x36',
    sheet_count: 30,
    drive_link: 'https://drive.google.com/drive/folders/abc',
    drive_access_ok: true,
    designer_name: null,
    revisions_used: 0,
    revisions_included: 12,
    notes: null,
    payment_status: 'unpaid',
    paid_amount: 0,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

describe('Payment Webhooks (Razorpay & Stripe)', () => {
  it('verifies Razorpay HMAC-SHA256 signatures strictly against raw payload', () => {
    const secret = 'rzp_test_secret_12345';
    const rawBody = JSON.stringify({ event: 'payment.captured', id: 'evt_1' });
    const sig = createHmac('sha256', secret).update(rawBody).digest('hex');

    expect(verifyRazorpaySignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpaySignature(`${rawBody} `, sig, secret)).toBe(false);
    expect(verifyRazorpaySignature(rawBody, 'invalid', secret)).toBe(false);
  });

  it('verifies Stripe timestamped v1 signatures and rejects stale replay timestamps', () => {
    const secret = 'whsec_test_secret_67890';
    const rawBody = JSON.stringify({ id: 'evt_stripe_1', type: 'payment_intent.succeeded' });
    const now = 1_700_000_000;
    const validTs = now - 60;
    const staleTs = now - 600;

    const validSig = createHmac('sha256', secret)
      .update(`${validTs}.${rawBody}`)
      .digest('hex');
    const staleSig = createHmac('sha256', secret)
      .update(`${staleTs}.${rawBody}`)
      .digest('hex');

    expect(
      verifyStripeSignature(rawBody, `t=${validTs},v1=${validSig}`, secret, 300, now)
    ).toBe(true);

    expect(
      verifyStripeSignature(rawBody, `t=${staleTs},v1=${staleSig}`, secret, 300, now)
    ).toBe(false);
  });

  it('processes Razorpay webhook atomically and deduplicates repeated deliveries', async () => {
    const order = makeOrder();
    const { adapter, orders, auditLogs, notifications } =
      createMemoryWebhookStore([order]);

    const rawBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_Rzp999',
            amount: 850000, // 8500.00 INR
            currency: 'INR',
            notes: {
              order_code: 'SKM1001',
              payment_type: 'advance',
            },
          },
        },
      },
    });

    const headers = new Headers({ 'x-razorpay-event-id': 'evt_rzp_001' });
    const event = parseRazorpayWebhook(rawBody, headers);

    const first = await processNormalizedWebhook(adapter, event);
    expect(first.duplicate).toBe(false);
    expect(first.status).toBe('processed');
    expect(first.paymentStatus).toBe('partial');
    expect(first.orderStatus).toBe('in_design');

    const storedOrder = orders.get(order.id)!;
    expect(storedOrder.payment_provider).toBe('razorpay');
    expect(storedOrder.payment_reference).toBe('pay_Rzp999');
    expect(storedOrder.paid_amount).toBe(8500);
    expect(storedOrder.status).toBe('in_design');
    expect(auditLogs).toHaveLength(1);
    expect(notifications).toHaveLength(1);

    // Replay delivery of identical event_id must be deduplicated cleanly
    const second = await processNormalizedWebhook(adapter, event);
    expect(second.duplicate).toBe(true);
    expect(second.status).toBe('already_processed');
    expect(auditLogs).toHaveLength(1);
    expect(notifications).toHaveLength(1);
  });

  it('processes Stripe checkout.session.completed and advances review orders to approved', async () => {
    const order = makeOrder({ status: 'review' });
    const { adapter, orders } = createMemoryWebhookStore([order]);

    const rawBody = JSON.stringify({
      id: 'evt_stripe_500',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          payment_intent: 'pi_stripe_888',
          payment_status: 'paid',
          amount_total: 25000, // $250.00
          currency: 'usd',
          metadata: {
            order_id: order.id,
          },
        },
      },
    });

    const event = parseStripeWebhook(rawBody);
    const result = await processNormalizedWebhook(adapter, event);

    expect(result.status).toBe('processed');
    expect(result.paymentStatus).toBe('paid');
    expect(result.orderStatus).toBe('approved');

    const updated = orders.get(order.id)!;
    expect(updated.payment_provider).toBe('stripe');
    expect(updated.payment_reference).toBe('pi_stripe_888');
    expect(updated.paid_amount).toBe(250);
    expect(updated.status).toBe('approved');
  });
});

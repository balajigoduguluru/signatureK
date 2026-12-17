import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order } from '@/types/database';
import {
  verifyRazorpaySignature,
  verifyStripeSignature,
} from '@/lib/payments/webhooks';

const mockOrders = vi.hoisted(() => new Map<string, Order>());
const mockWebhookEvents = vi.hoisted(
  () => new Map<string, { id: string; status: string; order_id: string | null }>()
);

vi.mock('@/lib/security/redis', () => ({
  getRedisClient: vi.fn().mockResolvedValue(null),
  markRedisUnavailable: vi.fn(),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(() => {
    const makeWebhookQuery = () => ({
      insert(row: {
        provider: string;
        event_id: string;
        event_type: string;
        payload_hash: string;
        status: string;
      }) {
        return {
          select: () => ({
            single: async () => {
              const composite = `${row.provider}:${row.event_id}`;
              if (mockWebhookEvents.has(composite)) {
                return {
                  data: null,
                  error: { code: '23505', message: 'duplicate key value' },
                };
              }
              const record = {
                id: `wh_${mockWebhookEvents.size + 1}`,
                status: row.status,
                order_id: null,
              };
              mockWebhookEvents.set(composite, record);
              return { data: record, error: null };
            },
          }),
        };
      },
      select: () => ({
        eq: (_c1: string, provider: string) => ({
          eq: (_c2: string, eventId: string) => ({
            single: async () => ({
              data: mockWebhookEvents.get(`${provider}:${eventId}`) ?? null,
              error: null,
            }),
          }),
        }),
      }),
      update: (patch: { status?: string; order_id?: string | null }) => ({
        eq: async (_col: string, id: string) => {
          for (const rec of mockWebhookEvents.values()) {
            if (rec.id === id) {
              if (patch.status) rec.status = patch.status;
              if (patch.order_id !== undefined) rec.order_id = patch.order_id;
            }
          }
          return { error: null };
        },
      }),
    });

    const makeOrdersQuery = () => ({
      select: () => ({
        eq: (_col: string, val: string) => ({
          maybeSingle: async () => {
            const found =
              mockOrders.get(val) ??
              Array.from(mockOrders.values()).find((o) => o.order_code === val) ??
              null;
            return { data: found, error: null };
          },
        }),
      }),
      update: (patch: Partial<Order>) => ({
        eq: (_col: string, id: string) => ({
          select: () => ({
            single: async () => {
              const existing = mockOrders.get(id);
              if (!existing) return { data: null, error: { message: 'not found' } };
              const updated = { ...existing, ...patch } as Order;
              mockOrders.set(id, updated);
              return { data: updated, error: null };
            },
          }),
        }),
      }),
    });

    return {
      from: (table: string) => {
        if (table === 'webhook_events') return makeWebhookQuery();
        if (table === 'orders') return makeOrdersQuery();
        return {
          insert: async () => ({ error: null }),
        };
      },
      rpc: async (fnName: string, args: Record<string, unknown>) => {
        if (fnName !== 'apply_payment_webhook_atomic') {
          return { data: null, error: { message: `Unknown RPC ${fnName}` } };
        }
        const orderId = String(args.p_order_id ?? '');
        const webhookId = String(args.p_webhook_id ?? '');
        const existing = mockOrders.get(orderId);
        if (!existing) {
          return { data: null, error: { message: 'Order not found' } };
        }

        const nextStatus =
          (args.p_next_order_status as Order['status'] | null) ?? existing.status;
        const paymentStatus = args.p_payment_status as Order['payment_status'];
        const amount = Number(args.p_amount ?? 0);

        const updated: Order = {
          ...existing,
          status: nextStatus,
          payment_status: paymentStatus,
          paid_amount:
            paymentStatus === 'refunded'
              ? 0
              : Number(existing.paid_amount ?? 0) + amount,
          updated_at: new Date().toISOString(),
        };
        mockOrders.set(orderId, updated);

        for (const rec of mockWebhookEvents.values()) {
          if (rec.id === webhookId) {
            rec.status = 'processed';
            rec.order_id = orderId;
          }
        }

        return { data: updated, error: null };
      },
    };
  }),
}));

import { POST as razorpayPost } from '@/app/api/webhooks/razorpay/route';
import { POST as stripePost } from '@/app/api/webhooks/stripe/route';

const ORIG_RAZORPAY = process.env.RAZORPAY_WEBHOOK_SECRET;
const ORIG_STRIPE = process.env.STRIPE_WEBHOOK_SECRET;

function makeOrder(id: string): Order {
  return {
    id,
    order_code: 'SK-2026-0777',
    photographer_id: '00000000-0000-0000-0000-000000000099',
    status: 'awaiting_design',
    design_tier: 'premium',
    print_collection: 'Luxe',
    finish: 'Matte',
    size_tier: '12x36',
    sheet_count: 40,
    drive_link: 'https://drive.google.com/drive/folders/test',
    drive_access_ok: true,
    revisions_used: 0,
    revisions_included: 12,
    designer_name: null,
    notes: null,
    payment_status: 'unpaid',
    paid_amount: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

describe('Webhook signature verification and route integration', () => {
  beforeEach(() => {
    mockOrders.clear();
    mockWebhookEvents.clear();
    mockOrders.set(
      '00000000-0000-0000-0000-000000000777',
      makeOrder('00000000-0000-0000-0000-000000000777')
    );
    process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_test_secret_1234567890';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_stripe_secret_123456';
  });

  afterEach(() => {
    if (ORIG_RAZORPAY === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = ORIG_RAZORPAY;

    if (ORIG_STRIPE === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
    else process.env.STRIPE_WEBHOOK_SECRET = ORIG_STRIPE;
  });

  it('validates Razorpay and Stripe HMAC signatures including replay timestamp tolerance', () => {
    const body = '{"event":"payment.captured"}';
    const rzpSecret = 'rzp_test_secret_1234567890';
    const rzpSig = createHmac('sha256', rzpSecret).update(body).digest('hex');

    expect(verifyRazorpaySignature(body, rzpSig, rzpSecret)).toBe(true);
    expect(verifyRazorpaySignature(body, 'deadbeef', rzpSecret)).toBe(false);
    expect(verifyRazorpaySignature(body, `${rzpSig.slice(0, -1)}0`, rzpSecret)).toBe(false);

    const stripeSecret = 'whsec_test_stripe_secret_123456';
    const now = 1_700_000_000;
    const staleTs = now - 600;
    const validStripeSig = createHmac('sha256', stripeSecret)
      .update(`${now}.${body}`)
      .digest('hex');
    const staleStripeSig = createHmac('sha256', stripeSecret)
      .update(`${staleTs}.${body}`)
      .digest('hex');

    expect(
      verifyStripeSignature(
        body,
        `t=${now},v1=${validStripeSig}`,
        stripeSecret,
        300,
        now
      )
    ).toBe(true);
    expect(
      verifyStripeSignature(
        body,
        `t=${staleTs},v1=${staleStripeSig}`,
        stripeSecret,
        300,
        now
      )
    ).toBe(false);
  });

  it('rejects tampered Razorpay route deliveries with 401 and deduplicates valid deliveries', async () => {
    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_rzp_999',
            amount: 1_500_000,
            currency: 'INR',
            notes: {
              order_id: '00000000-0000-0000-0000-000000000777',
              payment_type: 'advance',
            },
          },
        },
      },
    });

    const badReq = new NextRequest(
      'https://signaturek.com/api/webhooks/razorpay',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-razorpay-signature': '0'.repeat(64),
          'x-razorpay-event-id': 'evt_rzp_unit_1',
        },
        body: payload,
      }
    );
    const badRes = await razorpayPost(badReq);
    expect(badRes.status).toBe(401);

    const validSig = createHmac(
      'sha256',
      process.env.RAZORPAY_WEBHOOK_SECRET!
    )
      .update(payload)
      .digest('hex');

    const goodReq = new NextRequest(
      'https://signaturek.com/api/webhooks/razorpay',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-razorpay-signature': validSig,
          'x-razorpay-event-id': 'evt_rzp_unit_1',
        },
        body: payload,
      }
    );
    const firstRes = await razorpayPost(goodReq);
    expect(firstRes.status).toBe(200);
    const firstJson = (await firstRes.json()) as {
      data: { duplicate: boolean; status: string };
    };
    expect(firstJson.data.duplicate).toBe(false);
    expect(firstJson.data.status).toBe('processed');

    // Duplicate replay
    const dupRes = await razorpayPost(
      new NextRequest('https://signaturek.com/api/webhooks/razorpay', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-razorpay-signature': validSig,
          'x-razorpay-event-id': 'evt_rzp_unit_1',
        },
        body: payload,
      })
    );
    expect(dupRes.status).toBe(200);
    const dupJson = (await dupRes.json()) as {
      data: { duplicate: boolean; status: string };
    };
    expect(dupJson.data.duplicate).toBe(true);
    expect(dupJson.data.status).toBe('already_processed');
  });

  it('rejects invalid Stripe signatures with 401 and processes valid checkout.session.completed', async () => {
    const existing = mockOrders.get('00000000-0000-0000-0000-000000000777')!;
    mockOrders.set('00000000-0000-0000-0000-000000000777', {
      ...existing,
      status: 'review',
    });

    const payload = JSON.stringify({
      id: 'evt_stripe_unit_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_1',
          amount_total: 25000,
          currency: 'usd',
          metadata: {
            order_id: '00000000-0000-0000-0000-000000000777',
          },
        },
      },
    });

    const badRes = await stripePost(
      new NextRequest('https://signaturek.com/api/webhooks/stripe', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'stripe-signature': 't=12345,v1=invalid',
        },
        body: payload,
      })
    );
    expect(badRes.status).toBe(401);

    const now = Math.floor(Date.now() / 1_000);
    const sig = createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET!)
      .update(`${now}.${payload}`)
      .digest('hex');

    const okRes = await stripePost(
      new NextRequest('https://signaturek.com/api/webhooks/stripe', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'stripe-signature': `t=${now},v1=${sig}`,
        },
        body: payload,
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as {
      data: { status: string; paymentStatus: string; orderStatus: string };
    };
    expect(okJson.data.status).toBe('processed');
    expect(okJson.data.paymentStatus).toBe('paid');
    expect(okJson.data.orderStatus).toBe('approved');
  });
});

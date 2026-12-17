import { describe, expect, it } from 'vitest';
import {
  scrubPiiValue,
  scrubSentryEvent,
  scrubStringPii,
} from '@/lib/observability/sentry';

describe('Sentry PII scrubbing & correlation ID enrichment', () => {
  it('masks inline emails, bearer tokens, JWTs, phone numbers, and Drive URLs', () => {
    const raw =
      'Failed for client@signaturek.com (+91 98765-43210) using Bearer secret_abc123 and https://drive.google.com/drive/folders/1AbCDefG';
    const scrubbed = scrubStringPii(raw);

    expect(scrubbed).not.toContain('client@signaturek.com');
    expect(scrubbed).not.toContain('98765-43210');
    expect(scrubbed).not.toContain('secret_abc123');
    expect(scrubbed).not.toContain('drive.google.com');
    expect(scrubbed).toContain('[REDACTED_EMAIL]');
    expect(scrubbed).toContain('[REDACTED_PHONE]');
    expect(scrubbed).toContain('Bearer [REDACTED]');
    expect(scrubbed).toContain('[REDACTED_DRIVE_URL]');
  });

  it('recursively scrubs sensitive fields in objects and arrays', () => {
    const payload = scrubPiiValue({
      orderId: 'SK-2026-0001',
      customer: {
        email: 'photographer@studio.in',
        phone: '+919988776655',
        drive_link: 'https://drive.google.com/file/d/xyz/view',
        tier: 'premium',
      },
      headers: {
        authorization: 'Bearer jwt-token-here',
        cookie: 'sk_access_token=abc',
        'x-request-id': 'req-12345678',
      },
    }) as Record<string, unknown>;

    expect(payload.orderId).toBe('SK-2026-0001');
    const customer = payload.customer as Record<string, unknown>;
    expect(customer.email).toBe('[REDACTED]');
    expect(customer.phone).toBe('[REDACTED]');
    expect(customer.drive_link).toBe('[REDACTED]');
    expect(customer.tier).toBe('premium');

    const headers = payload.headers as Record<string, unknown>;
    expect(headers.authorization).toBe('[REDACTED]');
    expect(headers.cookie).toBe('[REDACTED]');
    expect(headers['x-request-id']).toBe('req-12345678');
  });

  it('scrubs Sentry event user/request/exception fields and attaches correlation tags', () => {
    const rawEvent: {
      message: string;
      user: { id: string; role: string; email: string; ip_address: string };
      request: {
        url: string;
        cookies?: Record<string, string>;
        headers: Record<string, string>;
        data: { drive_link: string; sheet_count: number };
      };
      exception: { values: Array<{ value: string }> };
      tags?: Record<string, string>;
    } = {
      message: 'Order failed for alice@example.com',
      user: {
        id: 'user-uuid-1',
        role: 'client',
        email: 'alice@example.com',
        ip_address: '203.0.113.5',
      },
      request: {
        url: 'https://signaturek.com/api/orders',
        cookies: { sk_access_token: 'secret' },
        headers: {
          cookie: 'sk_access_token=secret',
          'x-forwarded-for': '203.0.113.5',
        },
        data: {
          drive_link: 'https://drive.google.com/drive/folders/abc',
          sheet_count: 40,
        },
      },
      exception: {
        values: [{ value: 'Token Bearer abc123xyz failed for bob@test.org' }],
      },
    };
    const event = scrubSentryEvent(rawEvent, 'req-corr-99887766');

    expect(event.message).toBe('Order failed for [REDACTED_EMAIL]');
    expect(event.user).toEqual({ id: 'user-uuid-1', role: 'client' });
    expect(event.request?.cookies).toBeUndefined();
    expect(event.request?.headers).toEqual({
      cookie: '[REDACTED]',
      'x-forwarded-for': '[REDACTED]',
    });
    expect(event.request?.data).toEqual({
      drive_link: '[REDACTED]',
      sheet_count: 40,
    });
    expect(event.exception?.values?.[0]?.value).not.toContain('bob@test.org');
    expect(event.tags).toEqual({
      correlation_id: 'req-corr-99887766',
      requestId: 'req-corr-99887766',
    });
  });
});

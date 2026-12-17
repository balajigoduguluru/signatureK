import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import {
  getRequestId,
  resolveRequestId,
  runWithRequestContext,
  setRequestUserId,
} from '@/lib/observability/context';
import { createLogger } from '@/lib/observability/logger';

function createMemoryLogSink() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      lines.push(chunk.toString());
      callback();
    },
  });
  return { lines, stream };
}

describe('Structured Logging & AsyncLocalStorage Request Correlation', () => {
  it('propagates X-Request-ID across async boundaries and rejects unsafe header input', () => {
    const validId = resolveRequestId(
      new Headers({ 'x-request-id': 'req-trace-12345' })
    );
    expect(validId).toBe('req-trace-12345');

    const unsafeId = resolveRequestId(
      new Headers({ 'x-request-id': 'bad header value!' })
    );
    expect(unsafeId).not.toBe('bad header value!');
    expect(unsafeId.length).toBeGreaterThan(20);
  });

  it('automatically attaches requestId and userId while redacting sensitive fields', async () => {
    const { lines, stream } = createMemoryLogSink();
    const testLogger = createLogger(stream, 'info');

    await runWithRequestContext(
      {
        requestId: 'corr-abc-987654',
        method: 'POST',
        path: '/api/auth/login',
        ip: '127.0.0.1',
        startTime: Date.now(),
      },
      async () => {
        await Promise.resolve();
        expect(getRequestId()).toBe('corr-abc-987654');
        setRequestUserId('user-42');

        testLogger.info(
          {
            password: 'super-secret-password',
            accessToken: 'jwt-secret-token',
            refreshToken: 'jwt-refresh-token',
            email: 'private@studio.com',
            headers: {
              authorization: 'Bearer top-secret',
              cookie: 'sk_access_token=abc',
            },
            safeField: 'visible-value',
          },
          'User authentication event'
        );
      }
    );

    expect(lines.length).toBe(1);
    const parsed = JSON.parse(lines[0]) as Record<string, unknown>;
    expect(parsed.requestId).toBe('corr-abc-987654');
    expect(parsed.userId).toBe('user-42');
    expect(parsed.method).toBe('POST');
    expect(parsed.path).toBe('/api/auth/login');
    expect(parsed.password).toBe('[REDACTED]');
    expect(parsed.accessToken).toBe('[REDACTED]');
    expect(parsed.refreshToken).toBe('[REDACTED]');
    expect(parsed.email).toBe('[REDACTED]');
    expect(
      (parsed.headers as Record<string, unknown>).authorization
    ).toBe('[REDACTED]');
    expect((parsed.headers as Record<string, unknown>).cookie).toBe(
      '[REDACTED]'
    );
    expect(parsed.safeField).toBe('visible-value');
  });
});

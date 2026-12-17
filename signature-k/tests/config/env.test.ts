import { describe, expect, it } from 'vitest';
import { EnvValidationError, serverEnv, validateEnv } from '@/config/env';

describe('Environment Variable Validation (src/config/env.ts)', () => {
  it('validates complete production server and public client config', () => {
    const result = validateEnv(
      {
        NODE_ENV: 'production',
        NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-with-sufficient-length-123456',
        NEXT_PUBLIC_INR_TO_USD_RATE: '85',
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-with-sufficient-length-123456',
        SESSION_SECRET: '0123456789abcdef0123456789abcdef',
        CRON_SECRET: 'cron-secret-value-12345',
        REDIS_URL: 'rediss://cache.example.com:6379',
        STRIPE_WEBHOOK_SECRET: 'whsec_test_valid_secret_value',
        SIGNATURE_K_TAX_RATE: '0.18',
        LOG_LEVEL: 'info',
      },
      { strict: true, skipValidation: false }
    );

    expect(result.client.NEXT_PUBLIC_INR_TO_USD_RATE).toBe(85);
    expect(result.server.SIGNATURE_K_TAX_RATE).toBe(0.18);
    expect(result.server.SESSION_SECRET).toHaveLength(32);
  });

  it('fails fast with EnvValidationError on missing or malformed variables', () => {
    expect(() =>
      validateEnv(
        {
          NODE_ENV: 'production',
          NEXT_PUBLIC_SUPABASE_URL: 'not-a-url',
          NEXT_PUBLIC_SUPABASE_ANON_KEY: 'short',
          SESSION_SECRET: 'too-short',
          REDIS_URL: 'http://not-redis',
          STRIPE_WEBHOOK_SECRET: 'bad_prefix_123456789',
        },
        { strict: true, skipValidation: false }
      )
    ).toThrow(EnvValidationError);
  });

  it('prevents browser code from accessing serverEnv secrets', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {};
    try {
      expect(() => serverEnv.SESSION_SECRET).toThrow(
        /server-side environment variable/i
      );
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }
  });
});

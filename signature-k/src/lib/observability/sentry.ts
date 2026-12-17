/**
 * Isomorphic Sentry configuration and strict PII scrubbing utilities.
 * Safe to import from Browser, Edge Middleware, and Node.js runtimes.
 */

export const SCRUBBED_KEY_NAMES = new Set<string>([
  'email',
  'phone',
  'mobile',
  'password',
  'newpassword',
  'currentpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'secret',
  'sessionsecret',
  'apikey',
  'api_key',
  'authorization',
  'cookie',
  'cookies',
  'set-cookie',
  'drive_link',
  'drivelink',
  'sk_access_token',
  'sk_refresh_token',
  'x-api-key',
  'x-forwarded-for',
  'x-real-ip',
  'x-razorpay-signature',
  'stripe-signature',
  'client_secret',
  'gstin',
  'pan',
  'aadhaar',
  'address',
  'street',
  'ip',
  'ip_address',
  'username',
]);

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const DRIVE_URL_PATTERN =
  /https:\/\/(?:drive|docs)\.google\.com\/[^\s"'<>)]+/gi;
const PHONE_PATTERN =
  /(?<![A-Za-z0-9-])(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}(?![A-Za-z0-9-])/g;

const REDACTED = '[REDACTED]';

export function scrubStringPii(input: string): string {
  return input
    .replace(DRIVE_URL_PATTERN, '[REDACTED_DRIVE_URL]')
    .replace(EMAIL_PATTERN, '[REDACTED_EMAIL]')
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]')
    .replace(JWT_PATTERN, '[REDACTED_JWT]')
    .replace(PHONE_PATTERN, '[REDACTED_PHONE]');
}

function normalizeKeyForCheck(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

export function isSensitiveKey(key?: string): boolean {
  if (!key) return false;
  const lowered = key.toLowerCase();
  if (SCRUBBED_KEY_NAMES.has(lowered)) return true;

  const compact = normalizeKeyForCheck(lowered);
  if (SCRUBBED_KEY_NAMES.has(compact)) return true;

  return (
    lowered.includes('password') ||
    lowered.includes('secret') ||
    lowered.includes('token') ||
    lowered.includes('cookie') ||
    lowered.includes('authorization') ||
    lowered.includes('apikey') ||
    lowered.includes('api_key')
  );
}

export function scrubPiiValue(
  value: unknown,
  keyHint?: string,
  depth = 0
): unknown {
  if (keyHint && isSensitiveKey(keyHint)) {
    return REDACTED;
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return scrubStringPii(value);
  }

  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return value;
  }

  if (depth >= 8) {
    return '[TRUNCATED]';
  }

  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiValue(item, undefined, depth + 1));
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubStringPii(value.message),
    };
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const output: Record<string, unknown> = {};
    for (const [entryKey, entryVal] of entries) {
      output[entryKey] = scrubPiiValue(entryVal, entryKey, depth + 1);
    }
    return output;
  }

  return String(value);
}

export interface ScrubSentryOptions {
  correlationId?: string;
}

export function scrubSentryEvent<T extends object>(
  event: T,
  options: ScrubSentryOptions | string = {}
): T {
  const correlationId =
    typeof options === 'string' ? options : options.correlationId;
  const clone = { ...(event as Record<string, unknown>) };

  if (typeof clone.message === 'string') {
    clone.message = scrubStringPii(clone.message);
  }

  if (clone.user && typeof clone.user === 'object') {
    const rawUser = clone.user as Record<string, unknown>;
    const safeUser: Record<string, unknown> = {};
    if (typeof rawUser.id === 'string' || typeof rawUser.id === 'number') {
      safeUser.id = rawUser.id;
    }
    if (typeof rawUser.role === 'string') {
      safeUser.role = rawUser.role;
    }
    if (typeof rawUser.segment === 'string') {
      safeUser.segment = rawUser.segment;
    }
    clone.user = safeUser;
  }

  if (clone.request && typeof clone.request === 'object') {
    const req = { ...(clone.request as Record<string, unknown>) };
    delete req.cookies;
    if (req.headers && typeof req.headers === 'object') {
      req.headers = scrubPiiValue(req.headers, undefined, 0);
    }
    if (req.data !== undefined) {
      req.data = scrubPiiValue(req.data, undefined, 0);
    }
    if (req.query_string !== undefined) {
      req.query_string = scrubPiiValue(req.query_string, undefined, 0);
    }
    if (typeof req.url === 'string') {
      req.url = scrubStringPii(req.url);
    }
    clone.request = req;
  }

  if (clone.extra && typeof clone.extra === 'object') {
    clone.extra = scrubPiiValue(clone.extra, undefined, 0);
  }

  if (clone.contexts && typeof clone.contexts === 'object') {
    clone.contexts = scrubPiiValue(clone.contexts, undefined, 0);
  }

  if (Array.isArray(clone.breadcrumbs)) {
    clone.breadcrumbs = clone.breadcrumbs.map((crumb) => {
      if (!crumb || typeof crumb !== 'object') return crumb;
      const item = { ...(crumb as Record<string, unknown>) };
      if (typeof item.message === 'string') {
        item.message = scrubStringPii(item.message);
      }
      if (item.data && typeof item.data === 'object') {
        item.data = scrubPiiValue(item.data, undefined, 0);
      }
      return item;
    });
  }

  if (
    clone.exception &&
    typeof clone.exception === 'object' &&
    Array.isArray((clone.exception as { values?: unknown[] }).values)
  ) {
    const exc = { ...(clone.exception as Record<string, unknown>) };
    exc.values = (exc.values as unknown[]).map((val) => {
      if (!val || typeof val !== 'object') return val;
      const item = { ...(val as Record<string, unknown>) };
      if (typeof item.value === 'string') {
        item.value = scrubStringPii(item.value);
      }
      return item;
    });
    clone.exception = exc;
  }

  if (correlationId) {
    const existingTags =
      clone.tags && typeof clone.tags === 'object'
        ? (clone.tags as Record<string, unknown>)
        : {};
    clone.tags = {
      ...existingTags,
      correlation_id: correlationId,
      requestId: correlationId,
    };
  }

  return clone as T;
}

export function resolveTracesSampleRate(rawRate?: string): number {
  if (process.env.NODE_ENV === 'test') {
    return 0;
  }
  if (rawRate !== undefined && rawRate.trim() !== '') {
    const parsed = Number(rawRate);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  }
  return process.env.NODE_ENV === 'production' ? 0.2 : 1.0;
}

export function getSentryRuntimeOptions(runtime: 'client' | 'server' | 'edge') {
  const dsn =
    runtime === 'client'
      ? process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || undefined
      : process.env.SENTRY_DSN?.trim() ||
        process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ||
        undefined;

  const environment =
    process.env.SENTRY_ENVIRONMENT?.trim() ||
    process.env.NODE_ENV ||
    'development';

  return {
    dsn,
    enabled: Boolean(dsn) && process.env.NODE_ENV !== 'test',
    environment,
    sendDefaultPii: false as const,
    tracesSampleRate: dsn
      ? resolveTracesSampleRate(process.env.SENTRY_TRACES_SAMPLE_RATE)
      : 0,
  };
}

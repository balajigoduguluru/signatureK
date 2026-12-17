export interface SecurityHeaderOptions {
  nonce?: string;
  isDev?: boolean;
}

export function buildContentSecurityPolicy(
  options: SecurityHeaderOptions = {}
): string {
  const isDev =
    options.isDev ??
    (process.env.NODE_ENV === 'development' &&
      process.env.VITEST !== 'true');
  const nonce = options.nonce?.trim();

  const scriptSources = ["'self'"];
  if (nonce) {
    scriptSources.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  } else {
    scriptSources.push("'unsafe-inline'");
  }
  if (isDev) {
    scriptSources.push("'unsafe-eval'");
  }

  const frameAncestors = isDev
    ? "frame-ancestors 'self' https://*.google.com https://*.run.app https://*.googlers.com"
    : "frame-ancestors 'none'";

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    frameAncestors,
    "form-action 'self'",
    `script-src ${scriptSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io",
    "media-src 'self' https:",
    "worker-src 'self'",
    "manifest-src 'self'",
  ];

  if (!isDev) {
    directives.push('upgrade-insecure-requests');
  }

  return `${directives.join('; ')};`;
}

export function getSecurityHeadersRecord(
  options: SecurityHeaderOptions = {}
): Record<string, string> {
  const isDev =
    options.isDev ??
    (process.env.NODE_ENV === 'development' &&
      process.env.VITEST !== 'true');

  const record: Record<string, string> = {
    'Strict-Transport-Security':
      'max-age=31536000; includeSubDomains; preload',
    'Content-Security-Policy': buildContentSecurityPolicy(options),
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'X-DNS-Prefetch-Control': 'off',
    'X-Permitted-Cross-Domain-Policies': 'none',
    'Cross-Origin-Opener-Policy': isDev ? 'unsafe-none' : 'same-origin',
    'Cross-Origin-Resource-Policy': isDev ? 'cross-origin' : 'same-origin',
    'Origin-Agent-Cluster': '?1',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy':
      'accelerator=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  };

  if (!isDev) {
    record['X-Frame-Options'] = 'DENY';
  } else {
    record['X-Frame-Options'] = 'SAMEORIGIN';
  }

  return record;
}

export function applySecurityHeaders(
  headers: Headers,
  options: SecurityHeaderOptions = {}
): void {
  const entries = Object.entries(getSecurityHeadersRecord(options));
  for (const [key, value] of entries) {
    headers.set(key, value);
  }
}

export function getNextConfigSecurityHeaders() {
  return Object.entries(getSecurityHeadersRecord()).map(([key, value]) => ({
    key,
    value,
  }));
}
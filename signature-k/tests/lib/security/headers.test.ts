import { describe, it, expect } from 'vitest';
import {
  applySecurityHeaders,
  buildContentSecurityPolicy,
} from '@/lib/security/headers';

describe('Security Headers', () => {
  it('applies HSTS, anti-clickjacking, anti-MIME-sniffing, and isolation headers', () => {
    const headers = new Headers();
    applySecurityHeaders(headers);

    expect(headers.get('Strict-Transport-Security')).toContain(
      'max-age=31536000'
    );
    expect(headers.get('Strict-Transport-Security')).toContain(
      'includeSubDomains'
    );
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('X-XSS-Protection')).toBe('1; mode=block');
    expect(headers.get('Referrer-Policy')).toBe(
      'strict-origin-when-cross-origin'
    );
    expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
  });

  it('applies strict Content Security Policy directives', () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { isDev: false });

    const csp = headers.get('Content-Security-Policy')!;
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("img-src 'self' data: https:");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('supports nonce-based strict-dynamic script policy without unsafe-inline', () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      nonce: 'abc123nonce',
    });

    expect(csp).toContain("'nonce-abc123nonce'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });
});
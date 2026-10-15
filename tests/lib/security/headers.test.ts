import { describe, it, expect } from 'vitest';
import { applySecurityHeaders } from '@/lib/security/headers';

describe('Security Headers', () => {
  it('should apply HSTS header', () => {
    const headers = new Headers();
    applySecurityHeaders(headers);
    expect(headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
  });

  it('should apply Content Security Policy', () => {
    const headers = new Headers();
    applySecurityHeaders(headers);
    const csp = headers.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("img-src 'self' data: https:");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
  });
});
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assertSameOriginForCookieMutation,
  requireAdminActor,
  requireRole,
  requireRouteAuthorization,
  requireSuperAdminActor,
} from '@/lib/auth/serverAuth';
import { issueSessionPair } from '@/lib/auth/session';
import {
  AuthenticationError,
  AuthorizationError,
} from '@/lib/utils/errors';

vi.mock('@/lib/security/redis', () => ({
  getRedisClient: vi.fn().mockResolvedValue(null),
  markRedisUnavailable: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
    },
  })),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

describe('Server RBAC guards and same-origin protection', () => {
  beforeEach(() => {
    process.env.SESSION_SECRET =
      'test-session-secret-for-rbac-unit-suite-32chars';
  });

  it('rejects unauthenticated requests with AuthenticationError (401)', async () => {
    const req = new NextRequest('https://signaturek.com/api/admin/orders', {
      method: 'GET',
    });

    await expect(requireAdminActor(req)).rejects.toThrowError(
      AuthenticationError
    );
    await expect(requireRouteAuthorization(req)).rejects.toThrowError(
      AuthenticationError
    );
  });

  it('enforces client < admin < superadmin hierarchy on API routes', async () => {
    const clientSession = await issueSessionPair({
      userId: 'client-1',
      role: 'customer',
      email: 'client@example.com',
    });
    const adminSession = await issueSessionPair({
      userId: 'admin-1',
      role: 'admin',
      email: 'admin@signaturek.com',
    });
    const superSession = await issueSessionPair({
      userId: 'super-1',
      role: 'superadmin',
      email: 'founder@signaturek.com',
    });

    const clientToggleReq = new NextRequest(
      'https://signaturek.com/api/admin/toggles',
      {
        method: 'PATCH',
        headers: {
          cookie: `sk_access_token=${clientSession.accessToken}`,
        },
      }
    );
    await expect(
      requireRouteAuthorization(clientToggleReq)
    ).rejects.toThrowError(AuthorizationError);

    const adminToggleReq = new NextRequest(
      'https://signaturek.com/api/admin/toggles',
      {
        method: 'PATCH',
        headers: {
          cookie: `sk_access_token=${adminSession.accessToken}`,
        },
      }
    );
    await expect(requireSuperAdminActor(adminToggleReq)).rejects.toThrowError(
      AuthorizationError
    );
    await expect(
      requireRouteAuthorization(adminToggleReq)
    ).rejects.toThrowError(AuthorizationError);

    const adminOrdersReq = new NextRequest(
      'https://signaturek.com/api/admin/orders',
      {
        method: 'GET',
        headers: {
          authorization: `Bearer ${adminSession.accessToken}`,
        },
      }
    );
    const adminActor = await requireAdminActor(adminOrdersReq);
    expect(adminActor.role).toBe('admin');

    const superToggleReq = new NextRequest(
      'https://signaturek.com/api/admin/toggles',
      {
        method: 'PATCH',
        headers: {
          cookie: `sk_access_token=${superSession.accessToken}`,
        },
      }
    );
    const superActor = await requireRouteAuthorization(superToggleReq);
    expect(superActor?.role).toBe('superadmin');

    const clientOrderCreateReq = new NextRequest(
      'https://signaturek.com/api/orders',
      {
        method: 'POST',
        headers: {
          cookie: `sk_access_token=${clientSession.accessToken}`,
        },
      }
    );
    const clientActor = await requireRole(
      'client',
      ['orders:create'],
      clientOrderCreateReq
    );
    expect(clientActor.role).toBe('client');
  });

  it('blocks cross-origin cookie-authenticated state mutations', () => {
    const crossOriginReq = new NextRequest('https://signaturek.com/api/orders', {
      method: 'POST',
      headers: {
        host: 'signaturek.com',
        origin: 'https://evil.attacker.test',
        cookie: 'sk_access_token=abc.def.ghi',
      },
    });
    expect(() =>
      assertSameOriginForCookieMutation(crossOriginReq)
    ).toThrowError(AuthorizationError);

    const sameOriginReq = new NextRequest('https://signaturek.com/api/orders', {
      method: 'POST',
      headers: {
        host: 'signaturek.com',
        origin: 'https://signaturek.com',
        cookie: 'sk_access_token=abc.def.ghi',
      },
    });
    expect(() =>
      assertSameOriginForCookieMutation(sameOriginReq)
    ).not.toThrow();
  });
});

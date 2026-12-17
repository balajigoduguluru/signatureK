import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { setRequestUserId } from '@/lib/observability/context';
import {
  AuthenticationError,
  AuthorizationError,
} from '@/lib/utils/errors';
import {
  authorizeResource,
  getRolePermissions,
  hasRole,
  normalizeRole,
  resolveRoutePolicy,
  type AppRole,
  type Permission,
} from './rbac';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  verifyActiveAccessToken,
} from './session';

export interface AuthenticatedActor {
  id: string;
  email: string;
  role: AppRole;
  permissions: Permission[];
  sessionFamilyId?: string;
  authSource: 'session_cookie' | 'supabase';
}

export async function getAuthenticatedActor(
  request?: NextRequest
): Promise<AuthenticatedActor | null> {
  // 1. Check HttpOnly sk_access_token cookie or Bearer token
  let rawToken: string | undefined;

  if (request) {
    rawToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
    if (!rawToken) {
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        rawToken = authHeader.slice(7).trim();
      }
    }
  } else {
    const cookieStore = await cookies();
    rawToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  }

  if (rawToken) {
    const payload = await verifyActiveAccessToken(rawToken);
    if (payload) {
      const role = normalizeRole(payload.role) ?? 'client';
      setRequestUserId(payload.sub);
      return {
        id: payload.sub,
        email: payload.email,
        role,
        permissions: getRolePermissions(role),
        sessionFamilyId: payload.sid,
        authSource: 'session_cookie',
      };
    }
  }

  // 2. Fallback to Supabase SSR session (supports existing Supabase auth sessions)
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return null;
  }
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role, email')
    .eq('id', user.id)
    .single();

  const role = normalizeRole(profile?.role) ?? 'client';
  const actor: AuthenticatedActor = {
    id: user.id,
    email: profile?.email ?? user.email ?? '',
    role,
    permissions: getRolePermissions(role),
    authSource: 'supabase',
  };
  setRequestUserId(actor.id);
  return actor;
}

export async function requireAuthenticatedActor(
  request?: NextRequest
): Promise<AuthenticatedActor> {
  const actor = await getAuthenticatedActor(request);
  if (!actor) {
    throw new AuthenticationError();
  }
  return actor;
}

export async function requireRole(
  requiredRole: AppRole,
  requiredPermissions: readonly Permission[] = [],
  request?: NextRequest
): Promise<AuthenticatedActor> {
  const actor = await requireAuthenticatedActor(request);
  const authorized = authorizeResource(
    { role: actor.role, permissions: actor.permissions },
    {
      requiredRole,
      requiredPermissions: [...requiredPermissions],
    }
  );
  if (!authorized) {
    throw new AuthorizationError(
      `Requires ${requiredRole} privileges`
    );
  }
  return actor;
}

export async function requireAdminActor(
  request?: NextRequest
): Promise<AuthenticatedActor> {
  return requireRole('admin', [], request);
}

export async function requireSuperAdminActor(
  request?: NextRequest
): Promise<AuthenticatedActor> {
  return requireRole('superadmin', [], request);
}

export async function requireRouteAuthorization(
  request: NextRequest
): Promise<AuthenticatedActor | null> {
  const policy = resolveRoutePolicy(
    request.nextUrl?.pathname ?? new URL(request.url).pathname,
    request.method
  );
  if (!policy) {
    return null;
  }

  const actor = await requireAuthenticatedActor(request);
  if (
    !hasRole(actor.role, policy.requiredRole) ||
    !authorizeResource(actor, {
      requiredRole: policy.requiredRole,
      requiredPermissions: policy.requiredPermissions
        ? [...policy.requiredPermissions]
        : undefined,
    })
  ) {
    throw new AuthorizationError(
      `Insufficient permissions for ${policy.requiredRole} resource`
    );
  }

  return actor;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Enforces same-origin validation for cookie-authenticated state-changing requests.
 */
export function assertSameOriginForCookieMutation(request: NextRequest): void {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const hasSessionCookie =
    Boolean(request.cookies.get(ACCESS_COOKIE_NAME)?.value) ||
    Boolean(request.cookies.get(REFRESH_COOKIE_NAME)?.value);

  if (!hasSessionCookie) {
    return;
  }

  const originHeader = request.headers.get('origin');
  if (!originHeader) {
    return;
  }

  const expectedHost =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!expectedHost) {
    return;
  }

  try {
    const originHost = new URL(originHeader).host;
    if (originHost !== expectedHost) {
      throw new AuthorizationError('Cross-origin cookie request blocked');
    }
  } catch (err) {
    if (err instanceof AuthorizationError) throw err;
    throw new AuthorizationError('Invalid request origin');
  }
}

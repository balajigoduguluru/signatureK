export type AppRole = 'client' | 'admin' | 'superadmin';

export type Permission =
  | 'orders:create'
  | 'orders:read:own'
  | 'orders:revision:request'
  | 'orders:read:all'
  | 'orders:update:all'
  | 'orders:refund:process'
  | 'quotations:read:own'
  | 'quotations:pdf:download'
  | 'quotations:manage'
  | 'notifications:read:own'
  | 'notifications:update:own'
  | 'profile:update:own'
  | 'uploads:verify'
  | 'enquiries:manage'
  | 'pricing:manage'
  | 'portfolio:manage'
  | 'cms:manage'
  | 'users:read:all'
  | 'users:role:assign'
  | 'analytics:read'
  | 'toggles:manage'
  | 'settings:manage'
  | 'audit:read'
  | 'retention:execute';

export interface User {
  role: string;
  permissions?: string[];
}

export interface Resource {
  requiredRole: string;
  requiredPermissions?: string[];
}

export interface RouteRbacPolicy {
  pattern: string;
  methods?: readonly string[];
  requiredRole: AppRole;
  requiredPermissions?: readonly Permission[];
}

export const ROLE_HIERARCHY: Record<AppRole, number> = {
  client: 1,
  admin: 2,
  superadmin: 3,
};

const CLIENT_PERMISSIONS: readonly Permission[] = [
  'orders:create',
  'orders:read:own',
  'orders:revision:request',
  'quotations:read:own',
  'quotations:pdf:download',
  'notifications:read:own',
  'notifications:update:own',
  'profile:update:own',
  'uploads:verify',
];

const ADMIN_EXTRA_PERMISSIONS: readonly Permission[] = [
  'orders:read:all',
  'orders:update:all',
  'orders:refund:process',
  'quotations:manage',
  'enquiries:manage',
  'pricing:manage',
  'portfolio:manage',
  'cms:manage',
  'users:read:all',
  'analytics:read',
];

const SUPERADMIN_EXTRA_PERMISSIONS: readonly Permission[] = [
  'toggles:manage',
  'settings:manage',
  'users:role:assign',
  'audit:read',
  'retention:execute',
];

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  client: CLIENT_PERMISSIONS,
  admin: [...CLIENT_PERMISSIONS, ...ADMIN_EXTRA_PERMISSIONS],
  superadmin: [
    ...CLIENT_PERMISSIONS,
    ...ADMIN_EXTRA_PERMISSIONS,
    ...SUPERADMIN_EXTRA_PERMISSIONS,
  ],
};

/**
 * Normalizes legacy role aliases (customer, photographer) to canonical AppRole.
 * Returns null for unrecognized roles (fail-closed).
 */
export function normalizeRole(role: string | null | undefined): AppRole | null {
  if (!role) return null;
  const lowered = role.trim().toLowerCase();
  if (lowered === 'client' || lowered === 'customer' || lowered === 'photographer') {
    return 'client';
  }
  if (lowered === 'admin') {
    return 'admin';
  }
  if (lowered === 'superadmin') {
    return 'superadmin';
  }
  return null;
}

export function getRolePermissions(role: string | null | undefined): Permission[] {
  const normalized = normalizeRole(role);
  if (!normalized) return [];
  return [...ROLE_PERMISSIONS[normalized]];
}

export function hasRole(
  userRole: string | null | undefined,
  requiredRole: AppRole
): boolean {
  const normalizedUser = normalizeRole(userRole);
  if (!normalizedUser) return false;
  return ROLE_HIERARCHY[normalizedUser] >= ROLE_HIERARCHY[requiredRole];
}

export function hasPermissions(
  user: User,
  requiredPermissions: readonly string[]
): boolean {
  if (requiredPermissions.length === 0) return true;
  const effectivePermissions = new Set<string>([
    ...getRolePermissions(user.role),
    ...(user.permissions ?? []),
  ]);
  return requiredPermissions.every((perm) => effectivePermissions.has(perm));
}

export function authorizeResource(user: User, resource: Resource): boolean {
  const normalizedUser = normalizeRole(user.role);
  const normalizedRequired = normalizeRole(resource.requiredRole);

  if (!normalizedUser || !normalizedRequired) {
    return false;
  }

  if (ROLE_HIERARCHY[normalizedUser] < ROLE_HIERARCHY[normalizedRequired]) {
    return false;
  }

  if (resource.requiredPermissions && resource.requiredPermissions.length > 0) {
    return hasPermissions(user, resource.requiredPermissions);
  }

  return true;
}

/**
 * Ordered from most specific to least specific.
 */
export const ROUTE_RBAC_POLICIES: readonly RouteRbacPolicy[] = [
  // Superadmin-only platform governance & compliance endpoints
  {
    pattern: '/api/admin/toggles',
    methods: ['PATCH', 'POST', 'PUT', 'DELETE'],
    requiredRole: 'superadmin',
    requiredPermissions: ['toggles:manage'],
  },
  {
    pattern: '/api/cron/media-retention',
    requiredRole: 'superadmin',
    requiredPermissions: ['retention:execute'],
  },
  {
    pattern: '/admin/settings',
    requiredRole: 'superadmin',
    requiredPermissions: ['settings:manage'],
  },

  // Admin API routes
  {
    pattern: '/api/admin/orders',
    methods: ['GET'],
    requiredRole: 'admin',
    requiredPermissions: ['orders:read:all'],
  },
  {
    pattern: '/api/admin/orders',
    methods: ['PATCH', 'POST'],
    requiredRole: 'admin',
    requiredPermissions: ['orders:update:all'],
  },
  {
    pattern: '/api/admin/analytics',
    requiredRole: 'admin',
    requiredPermissions: ['analytics:read'],
  },
  {
    pattern: '/api/admin/users',
    requiredRole: 'admin',
    requiredPermissions: ['users:read:all'],
  },
  {
    pattern: '/api/admin/pricing',
    requiredRole: 'admin',
    requiredPermissions: ['pricing:manage'],
  },
  {
    pattern: '/api/admin/enquiries',
    requiredRole: 'admin',
    requiredPermissions: ['enquiries:manage'],
  },
  {
    pattern: '/api/admin/portfolio',
    requiredRole: 'admin',
    requiredPermissions: ['portfolio:manage'],
  },
  {
    pattern: '/api/admin/blog_posts',
    requiredRole: 'admin',
    requiredPermissions: ['cms:manage'],
  },
  {
    pattern: '/api/admin/faqs',
    requiredRole: 'admin',
    requiredPermissions: ['cms:manage'],
  },
  {
    pattern: '/api/admin/testimonials',
    requiredRole: 'admin',
    requiredPermissions: ['cms:manage'],
  },
  {
    pattern: '/api/admin',
    requiredRole: 'admin',
  },
  {
    pattern: '/admin',
    requiredRole: 'admin',
  },

  // Client portal & authenticated client API routes
  {
    pattern: '/api/orders',
    methods: ['POST'],
    requiredRole: 'client',
    requiredPermissions: ['orders:create'],
  },
  {
    pattern: '/api/orders',
    methods: ['GET'],
    requiredRole: 'client',
    requiredPermissions: ['orders:read:own'],
  },
  {
    pattern: '/api/quotations/pdf',
    requiredRole: 'client',
    requiredPermissions: ['quotations:pdf:download'],
  },
  {
    pattern: '/api/uploads/verify',
    requiredRole: 'client',
    requiredPermissions: ['uploads:verify'],
  },
  {
    pattern: '/api/notifications',
    requiredRole: 'client',
    requiredPermissions: ['notifications:read:own'],
  },
  {
    pattern: '/portal',
    requiredRole: 'client',
  },
];

export function resolveRoutePolicy(
  pathname: string,
  method = 'GET'
): RouteRbacPolicy | null {
  const upperMethod = method.toUpperCase();

  // /portal/login and GET /api/admin/toggles remain publicly accessible
  if (pathname === '/portal/login') return null;
  if (pathname === '/api/admin/toggles' && upperMethod === 'GET') return null;

  for (const policy of ROUTE_RBAC_POLICIES) {
    const pathMatches =
      pathname === policy.pattern ||
      pathname.startsWith(`${policy.pattern}/`);
    if (!pathMatches) continue;

    if (policy.methods && !policy.methods.includes(upperMethod)) {
      continue;
    }

    return policy;
  }

  return null;
}

export function evaluateRouteAccess(
  pathname: string,
  method: string,
  user: User | null | undefined
): { allowed: boolean; policy: RouteRbacPolicy | null; reason?: string } {
  const policy = resolveRoutePolicy(pathname, method);
  if (!policy) {
    return { allowed: true, policy: null };
  }

  if (!user) {
    return { allowed: false, policy, reason: 'unauthenticated' };
  }

  const permitted = authorizeResource(user, {
    requiredRole: policy.requiredRole,
    requiredPermissions: policy.requiredPermissions
      ? [...policy.requiredPermissions]
      : undefined,
  });

  if (!permitted) {
    return {
      allowed: false,
      policy,
      reason: `insufficient_role_or_permission:${policy.requiredRole}`,
    };
  }

  return { allowed: true, policy };
}
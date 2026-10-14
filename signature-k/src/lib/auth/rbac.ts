// src/lib/auth/rbac.ts
export interface User {
  role: string;
  permissions?: string[];
}

export interface Resource {
  requiredRole: string;
  requiredPermissions?: string[];
}

export function authorizeResource(user: User, resource: Resource): boolean {
  if (!user.role) return false;

  // Role-based check
  const roleHierarchy: Record<string, number> = {
    customer: 0,
    photographer: 1,
    designer: 2,
    admin: 3
  };

  const userLevel = roleHierarchy[user.role] || 0;
  const requiredLevel = roleHierarchy[resource.requiredRole] || 0;

  if (userLevel < requiredLevel) return false;

  // Permission-based check
  if (resource.requiredPermissions && user.permissions) {
    const hasAllPermissions = resource.requiredPermissions.every(perm =>
      user.permissions.includes(perm)
    );
    if (!hasAllPermissions) return false;
  }

  return true;
}
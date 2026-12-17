import { describe, it, expect } from 'vitest';
import {
  authorizeResource,
  evaluateRouteAccess,
  getRolePermissions,
  hasRole,
  normalizeRole,
} from '@/lib/auth/rbac';

describe('RBAC Authorization (client, admin, superadmin)', () => {
  it('denies access to unauthorized user role', () => {
    const user = { role: 'photographer' };
    const resource = { requiredRole: 'admin' };
    const result = authorizeResource(user, resource);
    expect(result).toBe(false);
  });

  it('normalizes client/photographer/customer aliases and enforces hierarchy', () => {
    expect(normalizeRole('photographer')).toBe('client');
    expect(normalizeRole('customer')).toBe('client');
    expect(normalizeRole('superadmin')).toBe('superadmin');
    expect(normalizeRole('unknown')).toBeNull();

    expect(hasRole('superadmin', 'admin')).toBe(true);
    expect(hasRole('superadmin', 'client')).toBe(true);
    expect(hasRole('admin', 'superadmin')).toBe(false);
    expect(hasRole('client', 'admin')).toBe(false);
  });

  it('enforces granular route permissions across client, admin, and superadmin', () => {
    // Client cannot access admin endpoints
    expect(
      evaluateRouteAccess('/api/admin/orders', 'GET', { role: 'client' }).allowed
    ).toBe(false);

    // Client can create orders and verify uploads
    expect(
      evaluateRouteAccess('/api/orders', 'POST', { role: 'client' }).allowed
    ).toBe(true);
    expect(
      evaluateRouteAccess('/api/uploads/verify', 'POST', { role: 'client' }).allowed
    ).toBe(true);

    // Admin can manage orders and read toggles, but cannot mutate toggles or run superadmin retention
    expect(
      evaluateRouteAccess('/api/admin/orders', 'PATCH', { role: 'admin' }).allowed
    ).toBe(true);
    expect(
      evaluateRouteAccess('/api/admin/toggles', 'GET', { role: 'admin' }).allowed
    ).toBe(true);
    expect(
      evaluateRouteAccess('/api/admin/toggles', 'PATCH', { role: 'admin' }).allowed
    ).toBe(false);
    expect(
      evaluateRouteAccess('/admin/settings', 'GET', { role: 'admin' }).allowed
    ).toBe(false);

    // Superadmin can mutate toggles, access settings, and execute retention
    expect(
      evaluateRouteAccess('/api/admin/toggles', 'PATCH', { role: 'superadmin' }).allowed
    ).toBe(true);
    expect(
      evaluateRouteAccess('/api/cron/media-retention', 'POST', {
        role: 'superadmin',
      }).allowed
    ).toBe(true);
    expect(getRolePermissions('superadmin')).toContain('toggles:manage');
  });
});
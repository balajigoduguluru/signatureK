import { describe, it, expect } from 'vitest';
import { authorizeResource } from '../../../src/lib/auth/rbac';

describe('RBAC Authorization', () => {
  it('should deny access to unauthorized user role', () => {
    const user = { role: 'photographer' };
    const resource = { requiredRole: 'admin' };
    const result = authorizeResource(user, resource);
    expect(result).toBe(false);
  });
});
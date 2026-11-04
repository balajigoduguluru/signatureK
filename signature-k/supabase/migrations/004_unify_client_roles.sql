-- ============================================================================
-- Signature K — Unify Client Roles
-- Migration: 004_unify_client_roles.sql
-- Description: Renames 'photographer' role to 'client' in the user_role ENUM
--              and updates all RLS policies, helper functions, and data to
--              use the unified 'client' role for the single client portal.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. UPDATE ENUM TYPE: replace 'photographer' with 'client'
-- ---------------------------------------------------------------------------
-- PostgreSQL does not support ALTER TYPE ... RENAME VALUE directly.
-- We use the standard approach: create a new type, cast, drop old, rename.
CREATE TYPE user_role_new AS ENUM ('admin', 'client');

ALTER TABLE public.users
  ALTER COLUMN role TYPE user_role_new
  USING CASE
    WHEN role = 'admin'::user_role THEN 'admin'::user_role_new
    WHEN role = 'photographer'::user_role THEN 'client'::user_role_new
    ELSE role::text::user_role_new
  END;

DROP TYPE public.user_role CASCADE;

ALTER TYPE public.user_role_new RENAME TO user_role;

-- ---------------------------------------------------------------------------
-- 2. UPDATE DEFAULT ROLE on users table
-- ---------------------------------------------------------------------------
ALTER TABLE public.users
  ALTER COLUMN role SET DEFAULT 'client';

-- ---------------------------------------------------------------------------
-- 3. UPDATE get_user_role() helper function return type
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_role user_role;
BEGIN
  SELECT role INTO v_role FROM public.users WHERE id = auth.uid();
  RETURN v_role;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. UPDATE RLS POLICIES (replace 'photographer' references with 'client')
-- ---------------------------------------------------------------------------
-- The existing policies reference get_user_role() = 'admin' which still works.
-- No policy text changes needed since they use 'admin' (unchanged) and
-- photographer_id/auth.uid() (unchanged column names).
-- However, any policy that explicitly compared role = 'photographer' would
-- need updating. Current policies only check 'admin' or auth.uid(), so no
-- SQL policy text changes are required.

-- ---------------------------------------------------------------------------
-- 5. UPDATE EXISTING DATA
-- ---------------------------------------------------------------------------
-- All existing 'photographer' rows are already converted by the ENUM cast
-- in step 1. No additional UPDATE needed.

-- ---------------------------------------------------------------------------
-- 6. UPDATE INDEX COMMENTS (optional, for clarity)
-- ---------------------------------------------------------------------------
COMMENT ON TABLE public.users IS 'Application-level user profiles linked 1:1 with Supabase Auth. Roles: admin, client.';
COMMENT ON INDEX idx_orders_photographer_id IS 'Index on orders.photographer_id (the client who placed the order).';

-- ============================================================================
-- End of migration 004_unify_client_roles.sql
-- ============================================================================

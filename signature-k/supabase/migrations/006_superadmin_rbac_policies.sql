-- ============================================================================
-- Signature K — Superadmin Role Extension & RBAC RLS Alignment
-- Migration: 006_superadmin_rbac_policies.sql
-- ============================================================================

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'superadmin';

-- Safe helper checking text representation so it executes inside single-tx migrations
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role::text INTO v_role FROM public.users WHERE id = auth.uid();
  RETURN v_role IN ('admin', 'superadmin');
END;
$$;

CREATE OR REPLACE FUNCTION public.is_superadmin_user()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role::text INTO v_role FROM public.users WHERE id = auth.uid();
  RETURN v_role = 'superadmin';
END;
$$;

-- Feature toggles mutations are strictly restricted to superadmin
DROP POLICY IF EXISTS feature_toggles_insert ON public.feature_toggles;
CREATE POLICY feature_toggles_insert ON public.feature_toggles
  FOR INSERT WITH CHECK (public.is_superadmin_user());

DROP POLICY IF EXISTS feature_toggles_update ON public.feature_toggles;
CREATE POLICY feature_toggles_update ON public.feature_toggles
  FOR UPDATE USING (public.is_superadmin_user());

-- Superadmin inherits admin read access to webhook_events and audit_logs
DROP POLICY IF EXISTS webhook_events_admin_select ON public.webhook_events;
CREATE POLICY webhook_events_admin_select ON public.webhook_events
  FOR SELECT USING (public.is_admin_user());

DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT USING (public.is_admin_user());

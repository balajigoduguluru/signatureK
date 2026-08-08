-- ============================================================================
-- Signature K — Seed Data
-- Migration: 002_seed_data.sql
-- Description: Inserts default feature toggles and sample pricing rows.
-- ============================================================================


-- ============================================================================
-- 1. FEATURE TOGGLES
-- ============================================================================
-- These flags gate features that are planned but not yet launched in v1.
-- Admin can flip them via the dashboard when the feature is ready.

INSERT INTO public.feature_toggles (key, label, is_enabled) VALUES
  ('payments',        'Online Payments',       false),
  ('customer_portal', 'Customer Portal',       false),
  ('whatsapp_api',    'WhatsApp Business API', false);


-- ============================================================================
-- 2. SAMPLE PRICING
-- ============================================================================
-- Covers all three design tiers with a mix of collections, finishes, and sizes.
-- Rates are in INR. Adjust once final pricing is confirmed.

INSERT INTO public.pricing (tier, collection, finish, size, rate, is_active) VALUES
  -- Basic tier
  ('basic',    'Classic',   'Matte',    '12x18', 150.00,  true),
  ('basic',    'Classic',   'Glossy',   '12x18', 160.00,  true),
  ('basic',    'Classic',   'Matte',    '12x36', 250.00,  true),

  -- Standard tier
  ('standard', 'Elegance',  'Matte',    '12x18', 250.00,  true),
  ('standard', 'Elegance',  'Glossy',   '12x18', 270.00,  true),
  ('standard', 'Elegance',  'Matte',    '12x36', 400.00,  true),
  ('standard', 'Timeless',  'Satin',    '14x20', 320.00,  true),

  -- Premium tier
  ('premium',  'Luxe',      'Satin',    '12x18', 450.00,  true),
  ('premium',  'Luxe',      'Glossy',   '12x36', 650.00,  true),
  ('premium',  'Signature', 'Matte',    '14x20', 500.00,  true),
  ('premium',  'Signature', 'Glossy',   '14x20', 520.00,  true),
  ('premium',  'Signature', 'Satin',    '16x24', 750.00,  true);


-- ============================================================================
-- End of migration 002_seed_data.sql
-- ============================================================================

-- ============================================================================
-- Signature K — Initial Database Schema
-- Migration: 001_initial_schema.sql
-- Description: Creates all ENUM types, 11 tables, indexes, triggers,
--              helper functions, and Row-Level Security policies.
-- ============================================================================


-- ============================================================================
-- 1. CUSTOM ENUM TYPES
-- ============================================================================

-- Drop types if they exist to allow re-running the script
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS order_status CASCADE;
DROP TYPE IF EXISTS design_tier CASCADE;
DROP TYPE IF EXISTS enquiry_source CASCADE;
DROP TYPE IF EXISTS enquiry_status CASCADE;
DROP TYPE IF EXISTS refund_status CASCADE;
DROP TYPE IF EXISTS notification_type CASCADE;

CREATE TYPE user_role AS ENUM ('admin', 'photographer');

CREATE TYPE order_status AS ENUM (
  'awaiting_design',
  'in_design',
  'review',
  'revision_requested',
  'approved',
  'printing',
  'quality_check',
  'dispatched',
  'delivered'
);

CREATE TYPE design_tier AS ENUM ('basic', 'standard', 'premium');

CREATE TYPE enquiry_source AS ENUM ('website', 'whatsapp', 'referral');

CREATE TYPE enquiry_status AS ENUM ('new', 'contacted', 'converted', 'closed');

CREATE TYPE refund_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TYPE notification_type AS ENUM (
  'order_update',
  'revision_request',
  'quotation',
  'refund_update',
  'general'
);


-- ============================================================================
-- 2. HELPER FUNCTIONS
-- ============================================================================

-- Returns the role of the currently authenticated user.
-- SECURITY DEFINER so RLS policies can call it without recursion on the
-- users table. Language plpgsql prevents Postgres from inlining the function.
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

-- Generic trigger function that sets `updated_at` to now() on every UPDATE.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- 3. TABLES
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 3.1  users
-- ---------------------------------------------------------------------------
CREATE TABLE public.users (
  id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT        NOT NULL UNIQUE,
  role       user_role   NOT NULL DEFAULT 'photographer',
  name       TEXT        NOT NULL,
  phone      TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.users IS 'Application-level user profiles linked 1:1 with Supabase Auth.';

-- ---------------------------------------------------------------------------
-- 3.2  orders
-- ---------------------------------------------------------------------------
CREATE TABLE public.orders (
  id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code         TEXT         NOT NULL UNIQUE,
  photographer_id    UUID         NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status             order_status NOT NULL DEFAULT 'awaiting_design',
  design_tier        design_tier  NOT NULL,
  print_collection   TEXT         NOT NULL,
  finish             TEXT         NOT NULL,
  size_tier          TEXT         NOT NULL,
  sheet_count        INTEGER      NOT NULL CHECK (sheet_count > 0),
  drive_link         TEXT         NOT NULL,
  drive_access_ok    BOOLEAN      NOT NULL DEFAULT false,
  designer_name      TEXT,
  revisions_used     INTEGER      NOT NULL DEFAULT 0,
  revisions_included INTEGER      NOT NULL,
  notes              TEXT,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.orders IS 'Album orders placed by photographers, tracked through the full production lifecycle.';

-- ---------------------------------------------------------------------------
-- 3.3  pricing
-- ---------------------------------------------------------------------------
CREATE TABLE public.pricing (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  tier       design_tier   NOT NULL,
  collection TEXT          NOT NULL,
  finish     TEXT          NOT NULL,
  size       TEXT          NOT NULL,
  rate       NUMERIC(10,2) NOT NULL CHECK (rate >= 0),
  is_active  BOOLEAN       NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.pricing IS 'Configurable pricing matrix keyed on tier × collection × finish × size.';

-- ---------------------------------------------------------------------------
-- 3.4  quotations
-- ---------------------------------------------------------------------------
CREATE TABLE public.quotations (
  id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID          NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  pdf_url      TEXT,
  total_amount NUMERIC(10,2) NOT NULL,
  status       TEXT          NOT NULL DEFAULT 'draft',
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.quotations IS 'Generated price quotations attached to orders.';

-- ---------------------------------------------------------------------------
-- 3.5  portfolio
-- ---------------------------------------------------------------------------
CREATE TABLE public.portfolio (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT        NOT NULL,
  category      TEXT        NOT NULL,
  description   TEXT,
  image_url     TEXT        NOT NULL,
  is_public     BOOLEAN     NOT NULL DEFAULT true,
  is_featured   BOOLEAN     NOT NULL DEFAULT false,
  display_order INTEGER     NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.portfolio IS 'Showcase gallery items managed by admin.';

-- ---------------------------------------------------------------------------
-- 3.6  enquiries
-- ---------------------------------------------------------------------------
CREATE TABLE public.enquiries (
  id         UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT           NOT NULL,
  email      TEXT,
  phone      TEXT,
  message    TEXT           NOT NULL,
  source     enquiry_source NOT NULL DEFAULT 'website',
  status     enquiry_status NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ    NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.enquiries IS 'Inbound enquiries from the public contact form / WhatsApp / referrals.';

-- ---------------------------------------------------------------------------
-- 3.7  testimonials
-- ---------------------------------------------------------------------------
CREATE TABLE public.testimonials (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT        NOT NULL,
  role         TEXT,
  content      TEXT        NOT NULL,
  rating       INTEGER     NOT NULL CHECK (rating >= 1 AND rating <= 5),
  avatar_url   TEXT,
  is_published BOOLEAN     NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.testimonials IS 'Customer testimonials curated and published by admin.';

-- ---------------------------------------------------------------------------
-- 3.8  blog_posts
-- ---------------------------------------------------------------------------
CREATE TABLE public.blog_posts (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT        NOT NULL,
  slug         TEXT        NOT NULL UNIQUE,
  excerpt      TEXT,
  content      TEXT        NOT NULL,
  cover_image  TEXT,
  is_published BOOLEAN     NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.blog_posts IS 'Blog / journal entries authored by admin.';

-- ---------------------------------------------------------------------------
-- 3.9  notifications
-- ---------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id         UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID              NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title      TEXT              NOT NULL,
  message    TEXT              NOT NULL,
  type       notification_type NOT NULL DEFAULT 'general',
  is_read    BOOLEAN           NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ       NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.notifications IS 'In-app notifications delivered to individual users.';

-- ---------------------------------------------------------------------------
-- 3.10 feature_toggles
-- ---------------------------------------------------------------------------
CREATE TABLE public.feature_toggles (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  key        TEXT        NOT NULL UNIQUE,
  label      TEXT        NOT NULL,
  is_enabled BOOLEAN     NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.feature_toggles IS 'Simple feature flags controlled by admin.';

-- ---------------------------------------------------------------------------
-- 3.11 refund_requests
-- ---------------------------------------------------------------------------
CREATE TABLE public.refund_requests (
  id         UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID          NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  reason     TEXT          NOT NULL,
  status     refund_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.refund_requests IS 'Refund requests raised by photographers against their orders.';


-- ============================================================================
-- 4. INDEXES
-- ============================================================================

CREATE INDEX idx_orders_photographer_id      ON public.orders        (photographer_id);
CREATE INDEX idx_orders_status               ON public.orders        (status);
CREATE INDEX idx_orders_order_code           ON public.orders        (order_code);
CREATE INDEX idx_notifications_user_read     ON public.notifications (user_id, is_read);
CREATE INDEX idx_blog_posts_slug             ON public.blog_posts    (slug);
CREATE INDEX idx_blog_posts_is_published     ON public.blog_posts    (is_published);
CREATE INDEX idx_portfolio_public_featured   ON public.portfolio     (is_public, is_featured);
CREATE INDEX idx_enquiries_status            ON public.enquiries     (status);
CREATE INDEX idx_pricing_tier_active         ON public.pricing       (tier, is_active);


-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================

-- Auto-update `updated_at` on orders
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Auto-update `updated_at` on blog_posts
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();


-- ============================================================================
-- 6. ROW-LEVEL SECURITY
-- ============================================================================

-- Enable RLS on every table
ALTER TABLE public.users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_toggles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;


-- ---------------------------------------------------------------------------
-- 6.1  users
-- ---------------------------------------------------------------------------

-- Photographers read their own row; admins read all rows.
CREATE POLICY users_select ON public.users
  FOR SELECT USING (
    id = auth.uid()
    OR public.get_user_role() = 'admin'
  );

-- Users can update their own profile only.
CREATE POLICY users_update ON public.users
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK  (id = auth.uid());

-- Inserts are performed by the service role (auth hook / signup trigger).
-- No authenticated-user INSERT policy is needed; the service role bypasses RLS.
CREATE POLICY users_insert ON public.users
  FOR INSERT WITH CHECK (false);
  -- Service-role inserts bypass RLS automatically.


-- ---------------------------------------------------------------------------
-- 6.2  orders
-- ---------------------------------------------------------------------------

-- Photographers see own orders; admins see all.
CREATE POLICY orders_select ON public.orders
  FOR SELECT USING (
    photographer_id = auth.uid()
    OR public.get_user_role() = 'admin'
  );

-- Photographers can create orders assigned to themselves.
CREATE POLICY orders_insert ON public.orders
  FOR INSERT WITH CHECK (
    photographer_id = auth.uid()
  );

-- Only admins can update orders (status transitions, designer assignment, etc.).
CREATE POLICY orders_update ON public.orders
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.3  pricing
-- ---------------------------------------------------------------------------

-- Public read — anyone (including anon) can view active pricing.
CREATE POLICY pricing_select ON public.pricing
  FOR SELECT USING (true);

-- Only admins can create pricing rows.
CREATE POLICY pricing_insert ON public.pricing
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

-- Only admins can update pricing rows.
CREATE POLICY pricing_update ON public.pricing
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

-- Only admins can delete pricing rows.
CREATE POLICY pricing_delete ON public.pricing
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.4  quotations
-- ---------------------------------------------------------------------------

-- Admins see all quotations; photographers see quotations for their own orders.
CREATE POLICY quotations_select ON public.quotations
  FOR SELECT USING (
    public.get_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = quotations.order_id
        AND orders.photographer_id = auth.uid()
    )
  );

-- Only admins / service role can create or update quotations.
CREATE POLICY quotations_insert ON public.quotations
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY quotations_update ON public.quotations
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.5  portfolio
-- ---------------------------------------------------------------------------

-- Public visitors see published items; admins see everything.
CREATE POLICY portfolio_select ON public.portfolio
  FOR SELECT USING (
    is_public = true
    OR public.get_user_role() = 'admin'
  );

CREATE POLICY portfolio_insert ON public.portfolio
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY portfolio_update ON public.portfolio
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

CREATE POLICY portfolio_delete ON public.portfolio
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.6  enquiries
-- ---------------------------------------------------------------------------

-- Only admins can read enquiries.
CREATE POLICY enquiries_select ON public.enquiries
  FOR SELECT USING (
    public.get_user_role() = 'admin'
  );

-- Anyone (including anonymous visitors) can submit an enquiry.
CREATE POLICY enquiries_insert ON public.enquiries
  FOR INSERT WITH CHECK (true);

-- Only admins can update enquiry status.
CREATE POLICY enquiries_update ON public.enquiries
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.7  testimonials
-- ---------------------------------------------------------------------------

-- Public visitors see published testimonials; admins see all.
CREATE POLICY testimonials_select ON public.testimonials
  FOR SELECT USING (
    is_published = true
    OR public.get_user_role() = 'admin'
  );

CREATE POLICY testimonials_insert ON public.testimonials
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY testimonials_update ON public.testimonials
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

CREATE POLICY testimonials_delete ON public.testimonials
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.8  blog_posts
-- ---------------------------------------------------------------------------

-- Public visitors see published posts; admins see drafts too.
CREATE POLICY blog_posts_select ON public.blog_posts
  FOR SELECT USING (
    is_published = true
    OR public.get_user_role() = 'admin'
  );

CREATE POLICY blog_posts_insert ON public.blog_posts
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY blog_posts_update ON public.blog_posts
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

CREATE POLICY blog_posts_delete ON public.blog_posts
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.9  notifications
-- ---------------------------------------------------------------------------

-- Users see only their own notifications.
CREATE POLICY notifications_select ON public.notifications
  FOR SELECT USING (
    user_id = auth.uid()
  );

-- Inserts are handled by service role / triggers only.
CREATE POLICY notifications_insert ON public.notifications
  FOR INSERT WITH CHECK (false);

-- Users can mark their own notifications as read.
CREATE POLICY notifications_update ON public.notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK  (user_id = auth.uid());


-- ---------------------------------------------------------------------------
-- 6.10 feature_toggles
-- ---------------------------------------------------------------------------

-- Anyone can read feature flags (needed on the client to gate UI).
CREATE POLICY feature_toggles_select ON public.feature_toggles
  FOR SELECT USING (true);

CREATE POLICY feature_toggles_insert ON public.feature_toggles
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY feature_toggles_update ON public.feature_toggles
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );


-- ---------------------------------------------------------------------------
-- 6.11 refund_requests
-- ---------------------------------------------------------------------------

-- Admins see all; photographers see refund requests linked to their own orders.
CREATE POLICY refund_requests_select ON public.refund_requests
  FOR SELECT USING (
    public.get_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = refund_requests.order_id
        AND orders.photographer_id = auth.uid()
    )
  );

-- Photographers can create refund requests for their own orders.
CREATE POLICY refund_requests_insert ON public.refund_requests
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = refund_requests.order_id
        AND orders.photographer_id = auth.uid()
    )
  );

-- Only admins can update refund requests (approve / reject).
CREATE POLICY refund_requests_update ON public.refund_requests
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );


-- ============================================================================
-- End of migration 001_initial_schema.sql
-- ============================================================================

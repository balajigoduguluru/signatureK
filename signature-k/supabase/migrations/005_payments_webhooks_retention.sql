-- ============================================================================
-- Signature K — Payments, Idempotent Webhooks & 30-Day Media Retention Audit
-- Migration: 005_payments_webhooks_retention.sql
-- ============================================================================

-- 1. Extend orders with payment tracking & retention lifecycle columns.
-- Allow drive_link to become NULL once the 30-day post-delivery purge runs,
-- while preserving all accounting & order metadata.
ALTER TABLE public.orders
  ALTER COLUMN drive_link DROP NOT NULL;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'partial', 'paid', 'refunded')),
  ADD COLUMN IF NOT EXISTS payment_provider TEXT
    CHECK (payment_provider IN ('razorpay', 'stripe')),
  ADD COLUMN IF NOT EXISTS payment_reference TEXT,
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS media_deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_retention
  ON public.orders (status, media_deleted_at, delivered_at)
  WHERE status = 'delivered' AND media_deleted_at IS NULL;

-- Track delivered_at automatically when status transitions to 'delivered'
CREATE OR REPLACE FUNCTION public.set_order_delivered_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS DISTINCT FROM 'delivered') AND NEW.delivered_at IS NULL THEN
    NEW.delivered_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_delivered_at ON public.orders;
CREATE TRIGGER trg_orders_delivered_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_order_delivered_at();

-- 2. Extend quotations with breakdown metadata & currency
ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS quote_number TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS document_type TEXT NOT NULL DEFAULT 'quotation'
    CHECK (document_type IN ('quotation', 'invoice'));

-- 3. Idempotent Webhook Events deduplication table
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      TEXT        NOT NULL CHECK (provider IN ('razorpay', 'stripe')),
  event_id      TEXT        NOT NULL,
  event_type    TEXT        NOT NULL,
  payload_hash  TEXT        NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'processing'
    CHECK (status IN ('processing', 'processed', 'ignored', 'failed')),
  order_id      UUID        REFERENCES public.orders(id) ON DELETE SET NULL,
  error_message TEXT,
  received_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at  TIMESTAMPTZ,
  CONSTRAINT uq_webhook_events_provider_event UNIQUE (provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_order_id ON public.webhook_events (order_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON public.webhook_events (status, received_at DESC);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY webhook_events_admin_select ON public.webhook_events
  FOR SELECT USING (public.get_user_role() = 'admin');

-- 4. Immutable Compliance & Data Retention Audit Logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type    TEXT        NOT NULL CHECK (actor_type IN ('cron', 'admin', 'webhook', 'system')),
  actor_id      TEXT,
  action        TEXT        NOT NULL,
  resource_type TEXT        NOT NULL,
  resource_id   UUID,
  details       JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created ON public.audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON public.audit_logs (resource_type, resource_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT USING (public.get_user_role() = 'admin');

-- 5. Atomic DB function to apply a verified payment webhook and mark event processed
CREATE OR REPLACE FUNCTION public.apply_payment_webhook_atomic(
  p_webhook_id UUID,
  p_order_id UUID,
  p_provider TEXT,
  p_payment_reference TEXT,
  p_amount NUMERIC,
  p_payment_status TEXT,
  p_next_order_status order_status DEFAULT NULL,
  p_audit_details JSONB DEFAULT '{}'::jsonb
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
BEGIN
  UPDATE public.orders
  SET
    payment_status = p_payment_status,
    payment_provider = p_provider,
    payment_reference = COALESCE(p_payment_reference, payment_reference),
    paid_amount = CASE
      WHEN p_payment_status = 'refunded' THEN paid_amount
      ELSE GREATEST(paid_amount, COALESCE(p_amount, paid_amount))
    END,
    paid_at = CASE
      WHEN p_payment_status IN ('paid', 'partial') AND paid_at IS NULL THEN now()
      ELSE paid_at
    END,
    status = COALESCE(p_next_order_status, status),
    updated_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found during atomic webhook processing', p_order_id;
  END IF;

  UPDATE public.webhook_events
  SET
    status = 'processed',
    order_id = p_order_id,
    processed_at = now()
  WHERE id = p_webhook_id;

  INSERT INTO public.audit_logs (actor_type, actor_id, action, resource_type, resource_id, details)
  VALUES (
    'webhook',
    p_provider,
    'payment.' || p_payment_status,
    'order',
    p_order_id,
    p_audit_details
  );

  RETURN v_order;
END;
$$;

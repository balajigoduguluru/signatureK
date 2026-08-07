-- ---------------------------------------------------------------------------
-- 3.x  faqs
-- ---------------------------------------------------------------------------
CREATE TABLE public.faqs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  question      TEXT        NOT NULL,
  answer        TEXT        NOT NULL,
  display_order INTEGER,
  is_published  BOOLEAN     NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.faqs IS 'Frequently asked questions curated by admin and shown on the public Testimonials/FAQ page.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY faqs_select ON public.faqs
  FOR SELECT USING (
    is_published = true
    OR public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_insert ON public.faqs
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_update ON public.faqs
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_delete ON public.faqs
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );

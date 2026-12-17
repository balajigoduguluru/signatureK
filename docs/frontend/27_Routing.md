# 27 — Routing

## Public
`/`, `/about`, `/services`, `/portfolio`, `/gallery`, `/pricing`, `/testimonials`, `/faq`, `/contact`, `/blog`, `/blog/[slug]`, `/privacy`, `/terms`, `/refund-policy`.

## Client Portal (auth-protected, role: client)
/portal/dashboard
/portal/orders
/portal/orders/[id]
/portal/quotations
/portal/quotations/[id]
/portal/profile
/portal/notifications

## Admin (auth-protected, role: admin)
/admin/dashboard
/admin/customers
/admin/orders
/admin/orders/[id]
/admin/pricing
/admin/portfolio
/admin/gallery
/admin/cms/blog
/admin/cms/testimonials
/admin/cms/faq
/admin/enquiries
/admin/settings

## Authentication
/login, /register, /forgot-password, /reset-password, /verify-email.

## Backend API (PDF, Webhooks, Uploads, Retention Cron & OpenAPI Docs)
`/api/orders/[id]/pdf`, `/api/quotations/pdf`, `/api/uploads/verify`, `/api/webhooks/razorpay`, `/api/webhooks/stripe`, `/api/cron/media-retention`, `/api/openapi.json`, `/api/docs`.

Route protection enforced via Next.js middleware checking Supabase session + role (plus webhook HMAC verification and `CRON_SECRET` / admin authorization on scheduled jobs).

---
*© Signature K — Prepared by balajigoduguluru*

# 19 — Database Schema

## Core Tables

- **users**
  - id, email, role (admin, client), name, phone, address, avatar_url, created_at
- **orders**
  - id, order_code (SKM1001), photographer_id, status, design_tier, print_collection, size_tier, sheet_count, drive_link (nullable after 30-day retention purge), drive_access_ok, designer_name, revisions_used, revisions_included, payment_status, payment_provider, payment_reference, paid_amount, paid_at, delivered_at, media_deleted_at, created_at, updated_at
- **pricing**
  - id, tier, collection, finish, size, rate
- **quotations**
  - id, order_id, quote_number, document_type, currency, subtotal, tax_amount, pdf_url, total_amount, status (pending, accepted, rejected), created_at
- **webhook_events**
  - id, provider (razorpay, stripe), event_id, event_type, payload_hash, status, order_id, error_message, received_at, processed_at
- **audit_logs**
  - id, actor_type, actor_id, action, resource_type, resource_id, details, created_at
- **portfolio**
  - id, title, category, media_type (image, video), image_url, is_public, is_featured
- **enquiries**
  - id, name, contact, message, source, status, created_at
- **testimonials**
  - id, name, content, rating, is_published, is_featured
- **blog_posts**
  - id, title, slug, content, category, published_at
- **notifications**
  - id, user_id, message, type, is_read, created_at
- **website_settings**
  - id, business_name, logo_url, contact_email, contact_phone, address, facebook_url, instagram_url, updated_at
- **feature_toggles**
  - id, key, is_enabled

---
*© Signature K — Prepared by balajigoduguluru*

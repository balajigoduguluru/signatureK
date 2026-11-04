# 19 — Database Schema

## Core Tables

- **users**
  - id, email, role (admin, client), name, phone, address, avatar_url, created_at
- **orders**
  - id, order_code (SKM1001), photographer_id, status, design_tier, print_collection, size_tier, sheet_count, drive_link, drive_access_ok, designer_name, revisions_used, revisions_included, created_at, updated_at
- **pricing**
  - id, tier, collection, finish, size, rate
- **quotations**
  - id, order_id, pdf_url, total_amount, status (pending, accepted, rejected), created_at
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

# 14 — System Architecture

## High-Level Overview
Next.js (frontend + API routes) ↔ Supabase (Postgres DB + Auth) ↔ Google Drive (file links) ↔ Cloudinary (image optimization) — deployed on Vercel, version-controlled on GitHub.

## Roles & Permissions (MVP)
Admin (full control) · Photographer (own orders only) · Customer (no login, form/WhatsApp only) · Designer (no login, Admin-managed).

## Feature Toggles
Photographer Portal, Payments (off), Customer Portal (off), Designer Portal (off), Portfolio, CMS sections, WhatsApp notifications (off), Public registration — stored in a `feature_toggles` table, checked at render/route level.

## Integrations
Google Drive (link validation, not API upload in v1), Email (transactional notifications), Cloudinary (image CDN).


---

*© Signature K — Prepared by balajigoduguluru*

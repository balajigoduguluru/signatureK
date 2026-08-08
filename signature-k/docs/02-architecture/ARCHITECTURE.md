Purpose: System Architecture · Status: Active · Last updated: 2026-07-18

# Signature K - System Architecture

## High-Level Overview
Next.js (frontend + API routes) ↔ Supabase (Postgres DB + Auth) ↔ Google Drive (file links) ↔ Cloudinary (image CDN). The application is deployed on Vercel and version-controlled on GitHub.

## Roles & Permissions (MVP)
- **Admin**: Full system control.
- **Photographer**: Can view and manage their own orders only.
- **Customer**: No login required (form/WhatsApp only).
- **Designer**: No login required (Admin-managed workflow).

## Feature Toggles
Key functionality (Photographer Portal, Payments, Customer Portal, Designer Portal, WhatsApp notifications) is controlled via a `feature_toggles` table, checked at the render/route level.

## Integrations
- **Google Drive**: Link validation for assets.
- **Email**: Transactional notifications.
- **Cloudinary**: Image optimization and delivery.

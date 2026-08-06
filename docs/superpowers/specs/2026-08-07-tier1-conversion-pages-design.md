# Tier 1 — Conversion Pages & Quote Flow Design

**Date:** 2026-08-07
**Status:** Approved
**Module:** Tier 1 (items 5–7 of the UI/UX recommendations)

---

## Summary

Three conversion-focused changes to the Signature K public site:

1. **Item 5** — The pricing calculator's "Request Official Quote" CTA currently drops the configured estimate. It will carry the estimate into the upload flow via query params and pre-fill the form.
2. **Item 6** — The single `/upload` page branches on auth state but doesn't explain the two jobs. It will present two explicit, clearly-labeled flows: **guest → "Request a Quote"**, **authenticated → "Start an Order"**.
3. **Item 7** — Publish the three missing PRD pages: **Blog**, **Gallery**, and **Testimonials/FAQ** (with a real FAQ feature), using the existing `blog_posts`, `testimonials`, and `portfolio` tables plus admin CRUD.

---

## Part 1 — Item 5: Request-Quote CTA on the pricing calculator

### Current state
- `src/app/(main)/pricing/page.tsx` computes `estimatedTotal = rate * sheetCount` and renders a "Request Official Quote" `<Link href="/contact">` (line ~290).
- The link discards the entire configured quote.

### Design
- Change the CTA to `/upload?tier=<T>&collection=<C>&finish=<F>&size=<S>&sheets=<N>` — only rendered when `estimatedTotal !== null`.
- When the rate is unavailable (`estimatedTotal === null`), keep the fallback text ("Rate unavailable for this combination. Please request an official quote.") with no CTA.
- `src/app/(main)/upload/page.tsx` reads the query params on load and pre-fills:
  - Authenticated → `designTier`, `printCollection`, `finish`, `sizeTier`, `sheetCount` form fields.
  - Guest → the config is folded into the enquiry message so the studio still receives the intended quote context.

### Files touched
- `src/app/(main)/pricing/page.tsx`
- `src/app/(main)/upload/page.tsx`

---

## Part 2 — Item 6: Split the upload page's two jobs

### Current state
- `/upload` branches on `authStatus` (`authenticated` vs `guest`), but the heading is always "Start a Project" and the two flows are visually merged.

### Design
Keep the single route (no new page). Make the two jobs explicit:
- **Guest** → heading **"Request a Quote"**; copy: *"Share your Google Drive link and our studio will prepare a quotation."* Fields: name, email, drive link, notes (+ optional config when pre-filled from pricing).
- **Authenticated** → heading **"Start an Order"**; copy: *"Configure your album and submit your images."* Fields: full config + drive link.
- An **auth-aware banner** states which flow the user is in and offers the cross-link:
  - Guest → "Sign in to start an order" (link to `/portal/login`).
  - Authenticated → "Just requesting a quote?" (link back to `/pricing`).

### Files touched
- `src/app/(main)/upload/page.tsx`

---

## Part 3 — Item 7: Publish Blog, Gallery, Testimonials/FAQ

### Data reality (verified)
- Tables exist: `blog_posts`, `testimonials`, `portfolio` (+ admin CRUD pages and admin API routes).
- Public `GET /api/blog_posts` and `GET /api/testimonials` routes were deleted in the ponytail cleanup (no consumers at the time). They are re-created now that public pages consume them.
- **No `faqs` table exists.** The FAQ admin page was deleted as a no-op in the cleanup.

### New pieces

1. **Public blog API**
   - `GET /api/blog_posts` → published posts, ordered by `published_at` desc.
   - `GET /api/blog_posts/[slug]` → a single published post by slug.

2. **Blog pages**
   - `src/app/(main)/blog/page.tsx` — listing: cover image, title, excerpt, date.
   - `src/app/(main)/blog/[slug]/page.tsx` — full article.
   - Uses `LoadingState`/`ErrorState` pattern + graceful empty state.

3. **Gallery page**
   - `src/app/(main)/gallery/page.tsx` — fullscreen lightbox/slideshow over **featured portfolio items** using the existing `/api/portfolio`. No new table.
   - Reuse the lightbox/fullscreen patterns already in the portfolio page.
   - Graceful empty state when no portfolio items exist.

4. **Public testimonials API**
   - `GET /api/testimonials` → published testimonials, ordered by `created_at` desc.

5. **Testimonials/FAQ page**
   - `src/app/(main)/testimonials/page.tsx` — testimonial cards (name, role, rating, content) + an FAQ accordion below.
   - FAQ accordion is a client component (`useState` to toggle open/close).

6. **Real FAQ feature**
   - Migration `supabase/migrations/003_faqs.sql`: `faqs` table (`id UUID PK`, `question TEXT NOT NULL`, `answer TEXT NOT NULL`, `display_order INT`, `is_published BOOL DEFAULT false`, `created_at TIMESTAMPTZ DEFAULT now()`) + RLS policies mirroring existing tables.
   - `src/app/api/admin/faqs/route.ts` — GET (all, for admin) + POST.
   - `src/app/api/admin/faqs/[id]/route.ts` — PATCH + DELETE.
   - `src/app/api/faqs/route.ts` — public GET (published, ordered by display_order).
   - Admin CMS FAQ page `src/app/admin/cms/faq/page.tsx` — re-created, now backed by the real table, following the same CRUD pattern as the blog/testimonials admin pages.
   - `src/lib/api/admin.ts` — `listFaqs`/`createFaq`/`updateFaq`/`removeFaq` helpers + `FaqItem`/`FaqInput` types (the previous no-op stub was removed during cleanup; these are added fresh).

7. **Header nav**
   - Add Blog, Gallery, Testimonials links to `src/components/Header.tsx`.
   - Final nav: home, about us, albums (portfolio), gallery, services, pricing, blog, testimonials, contact.

---

## Error / empty handling

- Public pages render their own inline loading spinner / error message (matching the `LoadingState`/`ErrorState` visual style used in the customer portal) and a graceful empty state when the API returns no rows. Do NOT import from `src/app/customer/shared.tsx` (that module is scoped to the customer route group).
- Admin FAQ page uses the same CRUD pattern as the existing blog/testimonials admin pages (form state, edit modal, toggle publish, delete).

---

## Out of scope

- No new Gallery table.
- No changes to the customer portal, admin dashboard, or quotation workflow (those remain on the roadmap).
- No auth changes beyond the existing `/api/auth/me` read.

---

## Verification

- `npx tsc --noEmit` passes.
- `npm run lint` passes.
- `npm run build` succeeds.
- Manual: visit `/blog`, `/gallery`, `/testimonials`, and `/pricing` → "Request Official Quote" → `/upload?tier=...` pre-fill.

---
*© Signature K — Prepared by balajigoduguluru*

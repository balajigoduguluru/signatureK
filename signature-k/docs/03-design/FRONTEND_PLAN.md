Purpose: Frontend Plan · Status: Active · Last updated: 2026-07-18

# Signature K - Frontend Plan

Based on the existing API endpoints, the Next.js App Router will be structured into four main route groups to handle public marketing, authentication, photographer operations, and administrative control.

## 1. Public App `(public)`
These pages do not require authentication and are primarily statically generated or server-rendered for SEO.
- **`/` (Home)**
  - **State**: Server-rendered marketing copy.
  - **APIs**: `GET /api/portfolio` (featured), `GET /api/testimonials` (highlights).
- **`/portfolio`**
  - **State**: Category filters, modal for image viewing.
  - **APIs**: `GET /api/portfolio`.
- **`/pricing`**
  - **State**: Display active rates.
  - **APIs**: `GET /api/pricing`.
- **`/blog`** & **`/blog/[id]`**
  - **State**: Blog list and individual post view.
  - **APIs**: `GET /api/blog_posts`.
- **`/contact`**
  - **State**: Form state (name, email, message), success/error messages.
  - **APIs**: `POST /api/enquiries`.

## 2. Authentication `(auth)`
Handles user onboarding and session management.
- **`/login`**
  - **State**: Form state (email, password), loading, error.
  - **APIs**: `POST /api/auth/login`.
- **`/register`**
  - **State**: Form state (name, email, password, phone), loading, error.
  - **APIs**: `POST /api/auth/register`.

## 3. Photographer Portal `(photographer)`
Requires active Supabase session. Restricted to photographers.
- **`/dashboard`**
  - **State**: User profile context, recent orders summary.
  - **APIs**: `GET /api/auth/me`, `GET /api/orders`.
- **`/orders`**
  - **State**: Order list, status filter (e.g., awaiting_design, revision_requested).
  - **APIs**: `GET /api/orders`.
- **`/orders/new`**
  - **State**: Multi-step form (tier, size, finish, drive link).
  - **APIs**: `POST /api/orders`.
- **`/orders/[id]`**
  - **State**: Detailed order view, revision history, revision modal state.
  - **APIs**: `GET /api/orders/[id]`, `POST /api/orders/[id]/revision`.
- **`/notifications`**
  - **State**: List of notifications, unread count.
  - **APIs**: `GET /api/notifications`, `PATCH /api/notifications/[id]`.

## 4. Admin Portal `(admin)`
Requires active session AND `role: 'admin'`.
- **`/admin/dashboard`**
  - **State**: Key metrics dashboard.
  - **APIs**: `GET /api/admin/analytics`.
- **`/admin/orders`**
  - **State**: Global order list, status updates.
  - **APIs**: `GET /api/admin/orders`, `PATCH /api/admin/orders/[id]`.
- **`/admin/cms/*`**
  - **State**: Data tables and CRUD modals for Blog, Portfolio, Pricing, Testimonials, Enquiries.
  - **APIs**: All standard CRUD endpoints under `/api/admin/*`.
- **`/admin/settings`**
  - **State**: Toggle switches.
  - **APIs**: `GET /api/admin/toggles`, `PATCH /api/admin/toggles`.

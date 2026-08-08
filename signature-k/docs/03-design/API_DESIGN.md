Purpose: API Design · Status: Active · Last updated: 2026-07-18

# Signature K Backend API Documentation

This document describes the actual API routes exposed by the Next.js backend, based on the current codebase inside `src/app/api`. 

All routes follow standard error handling conventions via a `handleApiError` utility and typically return a JSON structure: `{ success: boolean, data?: any, error?: any }`. Authentication and Authorization are handled via Supabase Auth and a `users` table profile check.

---

## Public Routes

These routes do not require authentication.

### Blog Posts
- **`GET /api/blog_posts`**
  - **Purpose:** Fetch published blog posts.
  - **Logic:** Queries `blog_posts` where `is_published: true`.
  - **Order:** `created_at` (descending).

### Enquiries
- **`POST /api/enquiries`**
  - **Purpose:** Submit a new contact enquiry.
  - **Validation:** Uses `createEnquirySchema`.
  - **Response:** 201 Created. Returns the inserted enquiry.

### Portfolio
- **`GET /api/portfolio`**
  - **Purpose:** Fetch public portfolio items.
  - **Logic:** Queries `portfolio` where `is_public: true`.
  - **Order:** `created_at` (descending).

### Pricing
- **`GET /api/pricing`**
  - **Purpose:** Fetch active pricing items.
  - **Logic:** Queries `pricing` where `is_active: true`.
  - **Order:** `rate` (ascending).

### Testimonials
- **`GET /api/testimonials`**
  - **Purpose:** Fetch published testimonials.
  - **Logic:** Queries `testimonials` where `is_published: true`.
  - **Order:** `created_at` (descending).

---

## Authentication Routes (`/api/auth/*`)

- **`POST /api/auth/login`**
  - **Validation:** `loginSchema` (email, password).
  - **Logic:** Authenticates with Supabase. Fetches corresponding profile from the `users` table.
  - **Response:** Returns session tokens (`access_token`, `refresh_token`, `expires_at`) and full `user` profile data.

- **`POST /api/auth/register`**
  - **Validation:** `registerSchema` (name, email, password, optional phone).
  - **Logic:** Signs up via Supabase Auth. Uses an admin service role client to insert a profile into the `users` table with `role: 'photographer'`. Reverts Auth creation if profile insert fails.
  - **Response:** 201 Created. Returns the `user` profile data.

- **`POST /api/auth/logout`**
  - **Logic:** Calls Supabase `signOut()`.
  - **Response:** `{ message: 'Successfully logged out' }`.

- **`GET /api/auth/me`**
  - **Logic:** Validates the session server-side and fetches the user's profile from the `users` table.
  - **Response:** Full `user` profile data.

- **`GET /api/auth/callback`**
  - **Purpose:** OAuth/Magic Link callback handler.
  - **Input:** URL query param `code`.
  - **Logic:** Exchanges code for a session.
  - **Redirects:** To `/dashboard` on success, or `/login` with error parameters on failure.

- **`POST /api/auth/reset-password`**
  - **Validation:** Validates email format.
  - **Logic:** Invokes Supabase reset password flow, redirecting to `/auth/update-password`.
  - **Response:** Always returns a generic success message to prevent email enumeration.

---

## Authenticated User Routes (Photographer)

These routes require a valid session (Supabase user context).

### Notifications
- **`GET /api/notifications`**
  - **Logic:** Fetches notifications belonging to `user.id`.
  - **Order:** `created_at` (descending).
- **`PATCH /api/notifications/[id]`**
  - **Logic:** Marks a specific notification as read (`is_read: true`) for `user.id`.

### Orders
- **`GET /api/orders`**
  - **Input:** Optional `status` query parameter.
  - **Logic:** Fetches orders for `photographer_id = user.id`.
  - **Order:** `created_at` (descending).
- **`POST /api/orders`**
  - **Validation:** `createOrderSchema`.
  - **Logic:** Generates an `order_code`. Sets `status` to `awaiting_design`. Evaluates `revisions_included` based on `design_tier` (premium: 12, standard: 8, otherwise 5).
  - **Response:** Returns created order.
- **`GET /api/orders/[id]`**
  - **Logic:** Fetches a single order belonging to `user.id`.
- **`POST /api/orders/[id]/revision`**
  - **Validation:** `{ message: string }` (min length 1).
  - **Logic:** Checks if `revisions_used < revisions_included`. If valid, increments `revisions_used`, updates status to `revision_requested`, appends the revision message to `notes`, and updates `updated_at`.

---

## Admin Routes (`/api/admin/*`)

These routes strictly require an authenticated session *and* a `role: 'admin'` check on the user's profile.

### Dashboard / Analytics
- **`GET /api/admin/analytics`**
  - **Logic:** Returns exact count metrics for `orders`, `users`, and `enquiries`.

### Blog Posts Management
- **`GET /api/admin/blog_posts`**: Fetches all blog posts (descending).
- **`POST /api/admin/blog_posts`**: Creates a blog post. Returns 201.
- **`PATCH /api/admin/blog_posts/[id]`**: Updates a blog post.
- **`DELETE /api/admin/blog_posts/[id]`**: Deletes a blog post.

### Enquiries Management
- **`GET /api/admin/enquiries`**: Fetches all enquiries (descending).
- **`POST /api/admin/enquiries`**: Creates an enquiry. Returns 201.
- **`PATCH /api/admin/enquiries/[id]`**: Updates an enquiry.
- **`DELETE /api/admin/enquiries/[id]`**: Deletes an enquiry.

### Orders Management
- **`GET /api/admin/orders`**
  - **Input:** Optional `status` query parameter.
  - **Logic:** Fetches all orders, doing an inner join to include `users(name, email)`.
- **`PATCH /api/admin/orders/[id]`**
  - **Validation:** `updateOrderSchema`.
  - **Logic:** Updates the order and sets `updated_at` to the current timestamp.

### Portfolio Management
- **`GET /api/admin/portfolio`**: Fetches all portfolio items.
- **`POST /api/admin/portfolio`**: Creates a portfolio item.
- **`PATCH /api/admin/portfolio/[id]`**: Updates a portfolio item.
- **`DELETE /api/admin/portfolio/[id]`**: Deletes a portfolio item.

### Pricing Management
- **`GET /api/admin/pricing`**: Fetches all pricing items.
- **`POST /api/admin/pricing`**
  - **Validation:** Validates `{ tier, collection, finish, size, rate, is_active }`. `rate` min 0, `is_active` defaults to true.
- **`PATCH /api/admin/pricing/[id]`**: Updates a pricing item with partial validation.
- **`DELETE /api/admin/pricing/[id]`**: Deletes a pricing item.

### Testimonials Management
- **`GET /api/admin/testimonials`**: Fetches all testimonials.
- **`POST /api/admin/testimonials`**: Creates a testimonial.
- **`PATCH /api/admin/testimonials/[id]`**: Updates a testimonial.
- **`DELETE /api/admin/testimonials/[id]`**: Deletes a testimonial.

### Feature Toggles
- **`GET /api/admin/toggles`**
  - **Logic:** Fetches all feature toggles.
- **`PATCH /api/admin/toggles`**
  - **Input:** JSON `{ id, is_enabled }`.
  - **Logic:** Updates the `is_enabled` status of a specific feature toggle by ID.

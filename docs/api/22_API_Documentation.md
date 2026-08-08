# 22 — API Documentation

## Auth
`POST /api/auth/register` — Photographer self-registration
`POST /api/auth/login`, `POST /api/auth/reset-password`

## Orders (Photographer)
`POST /api/orders` — create order
`GET /api/orders` — list own orders
`GET /api/orders/:id` — order detail + status timeline
`POST /api/orders/:id/revision-request`

## Orders (Admin)
`GET /api/admin/orders` — all orders, filterable
`PATCH /api/admin/orders/:id` — update status/assign designer
`POST /api/admin/orders/:id/refund` — approve/reject refund

## CMS (Admin)
`GET/POST/PATCH /api/admin/pricing`
`GET/POST/PATCH /api/admin/portfolio`
`GET/POST/PATCH /api/admin/testimonials`
`GET/POST/PATCH /api/admin/blog`

## Public
`POST /api/enquiries` — contact/quote form submission
`GET /api/portfolio` — public portfolio items


---

*© Signature K — Prepared by balajigoduguluru*

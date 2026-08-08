# 26 — Component Architecture

## Structure
`components/ui/` — atomic, reusable (Button, Card, Badge, Input, Modal).
`components/shared/` — cross-page composites (Navbar, Footer, WhatsAppButton, OrderTimeline).
Page-level components live inside their `app/` route folder, composed from `ui/` and `shared/`.

## Rules
No business logic inside `ui/` components — they're purely presentational. Data fetching happens in route-level Server Components or dedicated hooks, passed down as props.


---

*© Signature K — Prepared by balajigoduguluru*

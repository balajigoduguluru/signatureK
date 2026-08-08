# 28 — State Management

## Approach
Server Components + Supabase queries for data fetching (no global client-side store needed for MVP scale). React Context only for: current user/session, feature toggle flags (fetched once, provided app-wide).

## Forms
Local component state + basic validation; no heavy form library required for MVP's form complexity.

## Real-time (optional, v1.5)
Supabase real-time subscriptions can be added later for live order status updates without a rebuild.


---

*© Signature K — Prepared by balajigoduguluru*

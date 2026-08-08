# 24 — Authentication

## Method
Supabase Auth — email/password + Google OAuth.

## Flow
Register → email verification required before creating a project/order → login issues Supabase JWT → stored in httpOnly cookie → middleware reads role from `users` table for route protection.

## Password Reset
Standard email magic-link flow via Supabase.

## Staff Accounts
Admin accounts are created manually by the business owner — no public self-registration for Admin.


---

*© Signature K — Prepared by balajigoduguluru*

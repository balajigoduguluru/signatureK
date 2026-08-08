# 35 — Test Plan

## Scope
Functional testing of Admin + Photographer flows, cross-device responsive testing, role-permission testing (no privilege leaks), load testing of order creation under concurrent submissions.

## Types
Unit tests (utilities, pricing calculation logic), integration tests (API routes with test Supabase instance), manual QA (full order lifecycle walkthrough per role), accessibility audit (ARIA, keyboard nav).

## Tools
Vitest/Jest for unit + integration, Playwright for E2E flows, Lighthouse for performance/accessibility scoring.


---

*© Signature K — Prepared by balajigoduguluru*

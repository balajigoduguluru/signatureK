# 33 — Security Guidelines

- HTTPS enforced everywhere (Vercel default).
- Supabase Row Level Security (RLS) policies on every table — Photographers can only read/write their own orders; Admin has full access via a checked role claim.
- Input validation on every API route (server-side, never trust client-side validation alone).
- XSS protection: sanitize any user-generated content (testimonials, blog comments if enabled) before render.
- CSRF protection via same-site cookies + Supabase's built-in token handling.
- SQL injection: mitigated by using Supabase's parameterized query client, never raw string-concatenated SQL.
- File links: validate Drive URLs are well-formed and access-checked before trusting them, never execute or proxy arbitrary URLs.


---

*© Signature K — Prepared by balajigoduguluru*

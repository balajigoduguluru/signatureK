# 17 — Coding Standards

- TypeScript strict mode enabled project-wide; no implicit `any`.
- ESLint + Prettier enforced via pre-commit hook.
- Components: functional components + hooks only, no class components.
- One component per file; co-locate styles via Tailwind utility classes (no separate CSS files unless global).
- All API routes must validate input and return typed responses.
- Error handling: every async call wrapped in try/catch with user-facing fallback UI, never a silent failure.
- No hardcoded pricing, copy, or config — pull from database/CMS where applicable.


---

*© Signature K — Prepared by balajigoduguluru*

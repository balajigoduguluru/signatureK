# 38 — Deployment Guide

1. Push final code to GitHub `main` branch.
2. Connect repository to Vercel (free tier).
3. Set all environment variables from `34_Environment_Variables.md` in Vercel project settings.
4. Run production build (`next build`) — verify no errors.
5. Connect custom domain (only paid recurring item — annual registration).
6. Enable Vercel's automatic HTTPS.
7. Point Supabase project to production environment; verify RLS policies are active.
8. Smoke test all critical flows on the live URL before announcing launch.


---

*© Signature K — Prepared by balajigoduguluru*

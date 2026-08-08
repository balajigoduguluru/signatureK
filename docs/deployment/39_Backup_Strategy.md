# 39 — Backup Strategy

- Supabase automatic daily backups (free tier retention limits apply — verify current policy before relying on long retention).
- Weekly manual export of core tables (orders, pricing, users) to CSV, stored in a dedicated Google Drive backup folder.
- GitHub repository itself is the code backup — protected branch on `main`, no force-push allowed.


---

*© Signature K — Prepared by balajigoduguluru*

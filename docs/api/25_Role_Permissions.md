# 25 — Role Permissions Matrix

| Action | Superadmin | Admin | Client |
|---|---|---|---|
| View public site | ✔ | ✔ | ✔ |
| Register/login | ✔ (manual) | ✔ (manual) | ✔ (self) |
| Create order (`orders:create`) | ✔ | ✔ | ✔ |
| Verify upload / Drive link (`uploads:verify`) | ✔ | ✔ | ✔ |
| View own orders & download PDF (`orders:read:own`, `quotations:pdf:download`) | ✔ | ✔ | ✔ |
| View all orders & update workflow (`orders:read:all`, `orders:update:all`) | ✔ | ✔ | ✘ |
| Edit pricing / CMS / portfolio / enquiries (`pricing:manage`, `cms:manage`, `portfolio:manage`, `enquiries:manage`) | ✔ | ✔ | ✘ |
| Approve / reject refund (`orders:refund:process`) | ✔ | ✔ | ✘ |
| Platform toggles & settings (`toggles:manage`, `settings:manage`) | ✔ | ✘ | ✘ |
| Execute manual retention sweep & read audit logs (`retention:execute`, `audit:read`) | ✔ | ✘ | ✘ |

---
*© Signature K — Prepared by balajigoduguluru*

# 36 — Test Cases (Sample Set)

| ID | Case | Expected Result |
|---|---|---|
| TC-01 | Photographer submits invalid Drive link | Order blocked, "Awaiting Access" status shown |
| TC-02 | Photographer requests 6th revision on Basic tier | System flags as chargeable, requires Admin approval |
| TC-03 | Customer tries to access `/dashboard` | Redirected — no Customer login exists in v1 |
| TC-04 | Admin edits pricing rate | New rate reflected immediately in next quotation |
| TC-05 | Refund requested after status = printing | Request blocked per policy |
| TC-06 | Non-admin hits `/api/admin/orders` | 403 Forbidden |


---

*© Signature K — Prepared by balajigoduguluru*

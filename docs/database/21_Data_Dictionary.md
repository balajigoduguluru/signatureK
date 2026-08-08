# 21 — Data Dictionary

## orders
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| order_code | text | e.g. SKM1001, unique, sequential |
| photographer_id | uuid | FK → users.id |
| status | enum | awaiting_design, in_design, review, approved, printing, quality_check, dispatched, delivered |
| design_tier | enum | basic, standard, premium |
| revisions_used | int | default 0 |
| revisions_included | int | 5 / 8 / 12 based on tier |
| drive_link | text | validated URL |
| drive_access_ok | boolean | set after access check |

## pricing
| Column | Type | Notes |
|---|---|---|
| tier / collection / finish / size | text | matches Album Design Guide + Price Guide values |
| rate | numeric | per-sheet or per-unit rate, editable by Admin |


---

*© Signature K — Prepared by balajigoduguluru*

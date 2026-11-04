# 21 — Data Dictionary

## users
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| email | text | Unique |
| role | user_role | 'admin' or 'client' |
| name | text | |
| phone | text | |
| avatar_url | text | |
| created_at | timestamptz | |

## orders
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| order_code | text | e.g. SKM1001, unique, sequential |
| photographer_id | uuid | FK → users.id (the client who placed the order) |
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

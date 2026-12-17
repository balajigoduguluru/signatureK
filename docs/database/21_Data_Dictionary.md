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
| drive_link | text | validated URL (set to NULL on 30-day post-delivery purge) |
| drive_access_ok | boolean | set after access check |
| payment_status | text | unpaid, partial, paid, refunded |
| payment_provider | text | razorpay or stripe |
| payment_reference | text | provider transaction/payment id |
| paid_amount | numeric | total paid amount preserved across media retention purge |
| paid_at | timestamptz | timestamp of payment capture |
| delivered_at | timestamptz | delivery timestamp governing 30-day retention cutoff |
| media_deleted_at | timestamptz | set when client media link is purged |

## pricing
| Column | Type | Notes |
|---|---|---|
| tier / collection / finish / size | text | matches Album Design Guide + Price Guide values |
| rate | numeric | per-sheet or per-unit rate, editable by Admin |

## webhook_events
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| provider | text | 'razorpay' or 'stripe' |
| event_id | text | Unique per provider for idempotent deduplication |
| event_type | text | Payment or refund event name |
| payload_hash | text | SHA-256 of raw request body |
| status | text | processing, processed, ignored, failed |
| order_id | uuid | FK → orders.id |

## audit_logs
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| actor_type | text | cron, admin, webhook, system |
| action | text | e.g. media_retention.purged, payment.paid |
| resource_type / resource_id | text / uuid | Target entity reference |
| details | jsonb | Sanitized compliance metadata |

---
*© Signature K — Prepared by balajigoduguluru*

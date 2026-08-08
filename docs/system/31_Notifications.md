# 31 — Notifications

## Channels (v1)
In-app notification center + email. WhatsApp deferred to v1.5.

## Triggers
Order status change, new revision request, quotation issued, refund status update, new comment/message on an order.

## Format
Each notification: `{ user_id, message, type, is_read, created_at }` — read state tracked per user, cleared on view.


---

*© Signature K — Prepared by balajigoduguluru*

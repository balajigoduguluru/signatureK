# 30 — Order Lifecycle

```
awaiting_design → in_design → review → (revision_requested → in_design)* → approved → printing → quality_check → dispatched → delivered
```

- Revisions loop back to `in_design` up to the tier's included count; beyond that, Admin must manually approve a chargeable extra round before the loop continues.
- Refunds are only permitted while status is before `printing`.
- Each status change triggers a notification (see `31_Notifications.md`).


---

*© Signature K — Prepared by balajigoduguluru*

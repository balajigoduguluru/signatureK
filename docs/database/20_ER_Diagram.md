# 20 — ER Diagram (Text Description)

```
users (1) ───< orders (many)          [photographer_id → users.id]
orders (1) ───< quotations (many)
orders (1) ───< refund_requests (many)
users (1) ───< notifications (many)
pricing (independent lookup table, referenced by orders at calculation time)
portfolio, enquiries, testimonials, blog_posts, feature_toggles (independent tables, managed via Admin CMS)
```

A full visual ER diagram should be generated in a diagramming tool (e.g., Figma/Mermaid ERD) from this description once schema is finalized in Supabase.


---

*© Signature K — Prepared by balajigoduguluru*

# 23 — API Contracts (Sample Shapes)

## POST /api/orders (request)
```json
{
  "design_tier": "standard",
  "print_collection": "hp_indigo",
  "finish": "silk_matte",
  "size_tier": "mega",
  "sheet_count": 40,
  "drive_link": "https://drive.google.com/..."
}
```

## POST /api/orders (response)
```json
{
  "order_code": "SKM1042",
  "status": "awaiting_design",
  "estimated_total": 4000,
  "revisions_included": 8
}
```

## PATCH /api/admin/orders/:id (request)
```json
{ "status": "in_design", "designer_name": "Ravi" }
```


---

*© Signature K — Prepared by balajigoduguluru*

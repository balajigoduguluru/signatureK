# Signature K — Design System Foundation (Module 1)

**Date:** 2026-08-04
**Status:** Approved design brief
**App root:** `signature-k/`
**Module goal:** Build a world-class, fully token-driven design system foundation. Zero business-logic changes. Every future module (public, auth, customer, proof, admin) builds on this without revisiting tokens.

**Reference brands (mood, not layouts):** Apple, Leica, Polène, Aesop, COS, Framer, Linear, Vercel, Porsche, Notion, Stripe, editorial print.
**Anti-references (do NOT do):** wedding-website cliché, Webflow templates, flashy "luxury gold explosion", glassmorphism, neumorphism, heavy gradients, neon/blue glow, busy constellations, decorative dots.

## 1. Scope & Invariants

**In scope (this module only):**
- Canonical design-token system (color/surface/typography/spacing/radius/shadow/border/motion/icon/image)
- Global CSS foundation (`globals.css`)
- Light/Dark theme architecture (macOS-style switch, zero component rework)
- Typography system (Bodoni Moda display + Inter body)
- Global shell: Header, Footer
- UI primitive restyle: Button, Input, Modal, Card
- Component token classes: Badge, Chip, Divider, Accordion, Tabs, Tooltip, Toast, Progress, Breadcrumb, Timeline, Avatar, Empty states, Loading
- Shared motion primitives + `prefers-reduced-motion`
- Accessibility foundation
- Migration notes + implementation plan

**Out of scope (must NOT touch):**
- Page layouts, routes, links, navigation destinations
- Component APIs (props/signatures) — restyle only
- Business logic, forms, filters, upload flow, authentication, dashboards, database, data models
- `MASTER.md` / `design-system/pages/*` authored by the prior "Liquid Glass" system — superseded; will be reconciled in a doc pass (no page-code impact)

## 2. Design Philosophy

The experience reads **quiet, expensive, editorial, timeless, minimal, museum-quality, refined, architectural.** Luxury is carried by typography, spacing, hierarchy, material, photography, negative space, and motion — not effects.

## 3. Color System — one canonical token set

### Dark theme (canonical surface)
| Token | Value | Role |
|---|---|---|
| `--color-obsidian` | `#0B0B0B` | Primary page background |
| `--color-carbon` | `#141414` | Elevated surface |
| `--color-graphite` | `#1D1D1D` | Interactive / elevated hover |
| `--color-slate` | `#2A3138` | Cool secondary accent / muted surface |
| `--color-mist` | `#BCC3CB` | Cool secondary text |
| `--color-ivory` | `#F8F6F1` | Primary text |
| `--color-gold` | `#C9A86A` | Primary accent / CTA |
| `--color-gold-antique` | `#A98243` | Secondary accent, lines, metallic detail |
| `--color-hairline` | `rgba(248,246,241,.08)` | Dividers / borders |
| `--color-hairline-strong` | `rgba(248,246,241,.14)` | Elevated borders |

### Light theme (mirror, for macOS-style switch)
Same role names, light-equivalent values (soft ivory/paper surfaces, near-black text, same gold accents). Theme switch flips token values only — no component rewrite.

### Semantic aliases (every component consumes these, never raw hex)
Background, Foreground, Surface, `Surface-Elevated`, Overlay, Primary, Accent, Muted, Border, Ring, Success, Warning, Error, plus `surface-0..3` and `surface-overlay`. Success/warning/error stay semantically distinct colors (not gold).

### Legacy aliases (zero-break migration)
Existing `--color-brand*` names (`brandBg`, `brandSurface`, `brandDark`, `brandMuted`, `brandGold`, `brandGoldHover`, `brandBorder`) map to the new tokens so current pages keep rendering until restyled module-by-module.

## 4. Surface System
`Surface 0` (page, obsidian), `Surface 1` (carbon), `Surface 2` (graphite), `Surface 3` (slate-tinted elevated), `Surface Overlay` (modal/drawer, blur). Reused consistently by cards, dropdown, sidebar, modals, header, dashboard, tables.

## 5. Typography
- Display: **Bodoni Moda** (`--font-display`), replaces Playfair. Body: **Inter** (`--font-sans`).
- Scale (tokens, no random sizes): **Display XL, Display L, Display M, Heading, Title, Body, Small, Label, Caption.**
- Display serif reserved for selective display headlines; interface/tables/fields/dashboards use sans.
- Utility labels: body sans, uppercase, 0.70–0.75rem, 0.14–0.20em tracking.
- Editorial rhythm; intentional line breaks, composed sizes (not oversized by default).

## 6. Grid System
- Desktop **12 columns**; container **1440px**; content width **1280px**; reading width **720px**. Consistent gutters; no ad-hoc spacing.

## 7. Spacing System
Tokens: **4, 8, 12, 16, 24, 32, 48, 64, 96, 128.** Every component consumes these tokens.

## 8. Radius
**6** (controls/inputs), **12** (media cards), **20** (large feature surfaces), **999** (pill only where a compact action genuinely calls for it). Restrained by default.

## 9. Shadows
`--shadow-xs / s / m / l` — very subtle; dark surfaces lean on contrast, not shadow. No strong/glowing shadows.

## 10. Borders
**Hairlines only — 1px, via opacity.** No thick borders.

## 11. Iconography
**Lucide**, `strokeWidth 1.5`; 20px default, 24px hero, 16px inline; rounded appearance. No emojis-as-icons.

## 12. Images
Premium treatment: no heavy shadows, no oversaturation; warm highlights, consistent contrast, subtle monochrome grading; radii 12–16px. Clean photographic material — primary visual carrier.

## 13. Motion System
- Animation tokens: **Fast 150ms, Normal 250ms, Reveal 600ms, Page 900ms.**
- Reveal: fade + 16px translate, **once per viewport**; no bounce, no elastic.
- Hover: buttons 150ms, cards 150ms; image scale max **1.02**; no layout shift.
- **Respect `prefers-reduced-motion`:** disable parallax, 3D tilt, non-essential transitions.
- Use Framer Motion only for these meaningful motions.

## 14. Header (redesign)
Transparent over hero → near-black blur on scroll → **height compresses 80px → 68px**. Centered navigation. **Gold underline animation** on active/hover. Single "Get started" CTA. **Remove decorative dots.** Mobile: full-screen/side-sheet drawer preserving every route.

## 15. Footer (redesign)
Editorial layout, huge whitespace, hairline dividers, luxury spacing. Logo lock-up, newsletter, navigation, policies, social, contact — **all existing information preserved**, only redesigned. Feels like the closing page of an album.

## 16. UI Primitives (restyle only; same API)
- **Button:** Primary = champagne gold fill, dark text, subtle inner highlight, hover lift 2px + slight shadow increase, **no glossy shine**. Secondary = hairline border, soft hover. Ghost = minimal. Same variants/sizes.
- **Input:** dark inset surface, label above, gold focus ring, accessible errors. Same API.
- **Modal:** editorial dark panel, soft backdrop blur, quiet, premium, no glow. Same API.
- **Card:** panel with hairline; types Feature/Media/Dashboard/Information all consuming shared tokens. Same API.

## 17. Component Tokens (inheriting global tokens)
Badge, Chip, Divider, Accordion, Tabs, Tooltip, Toast, Progress, Breadcrumb, Timeline, Avatar, Empty States, Loading.

## 18. Accessibility
AA contrast (4.5:1 min body), visible keyboard focus, 44px touch targets, reduced-motion support, semantic HTML, descriptive alt text, labels for every field, sticky headers + reflow on mobile — no hidden essential data/actions, no horizontal overflow.

## 19. Environment / Implementation Notes
- `globals.css` (46 lines, currently defines only `--color-brand*`) will be rebuilt as the canonical token layer; orphaned shadcn `var(--color-*)` refs in primitives will now resolve via semantic aliases.
- `layout.tsx` swaps `Playfair_Display` → `Bodoni_Moda`.
- No dependency additions beyond what the project already has (Framer Motion, Lenis, Lucide all present).
- Preserve `outputFileTracingRoot` warnings as-is; no config changes.

## 20. Migration notes
- Legacy `brand*` tokens stay as aliases this module; page-level restyle (Modules 2–6) migrates utilities to semantic tokens.
- Do not proceed to Module 2 until Module 1 is complete, internally consistent, and every component consumes the new system.

## 21. Deliverables (this module produces)
1. Complete design token system
2. Global CSS foundation
3. Typography system
4. Color system (dark + light)
5. Motion system
6. Spacing, radius, shadow, border systems
7. Header redesign
8. Footer redesign
9. UI primitive restyling
10. Component tokens
11. Accessibility foundation
12. Light/Dark theme architecture
13. Migration notes
14. Implementation plan
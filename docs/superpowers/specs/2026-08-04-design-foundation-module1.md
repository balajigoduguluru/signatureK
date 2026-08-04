# Signature K — Design System Foundation (Module 1)

**Date:** 2026-08-04 (rev 2 — incorporates approved refinements)
**Status:** Approved
**App root:** `signature-k/`
**Module goal:** Build a world-class, fully token-driven design system foundation. Zero business-logic changes. Every future module (public, auth, customer, proof, admin) builds on this without revisiting tokens.

**Reference brands (mood, not layouts):** Apple, Leica, Polène, Aesop, COS, Framer, Linear, Vercel, Porsche, Notion, Stripe, editorial print.
**Anti-references (do NOT do):** wedding-website cliché, Webflow templates, flashy "luxury gold explosion", glassmorphism, neumorphism, heavy gradients, neon/blue glow, busy constellations, decorative dots.

## 0. Architecture — Theme-first, strict layering

```
Theme  →  Semantic Tokens  →  Component Tokens  →  Components  →  Pages
```

- **Theme layer** holds raw values (hex, px, ms) per theme (dark + light).
- **Semantic tokens** map raw values to roles (`background`, `foreground`, `surface-1`, `border`, `ring`, `elevation-1`…). Only this layer names colors/elevations.
- **Component tokens** (`--dt-btn-primary-bg`, `--dt-card-surface`, `--dt-status-success`…) compose semantic tokens.
- **Components consume only semantic or component tokens. Never raw color tokens, never hardcoded hex.**
- Pages consume components; pages never reach into raw tokens.

This makes theme switching a pure token-value swap — zero component rework (macOS-style).

## 1. Scope & Invariants

**In scope (this module only):**
- Canonical design-token system (theme → semantic → component; color/surface/elevation/typography/spacing/radius/shadow/border/motion/breakpoint/z-index/icon/image/state)
- Global CSS foundation (`globals.css`)
- Light/Dark theme architecture
- Typography system (Bodoni Moda display + Inter body)
- Global shell: Header, Footer
- UI primitive restyle: Button, Input, Modal, Card
- Component token classes: Badge, Chip, Divider, Accordion, Tabs, Tooltip, Toast, Progress, Breadcrumb, Timeline, Avatar, Skeletons, Tables, Pagination, Sidebar, Search, Command Palette, Status Badges, Notifications, Empty states, Loading
- Shared motion primitives + `prefers-reduced-motion`
- Accessibility foundation
- Migration notes + implementation plan

**Out of scope (must NOT touch):**
- Page layouts, routes, links, navigation destinations
- Component APIs (props/signatures) — restyle only
- Business logic, forms, filters, upload flow, authentication, dashboards, database, data models
- **Module 1 must NOT redesign page layouts or business functionality — it establishes the design foundation and restyles existing primitives only.** Page-level layout work happens in Modules 2–6.
- `MASTER.md` / `design-system/pages/*` authored by the prior "Liquid Glass" system — superseded; reconciled in a doc pass (no page-code impact)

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

### Light theme (mirror)
Same role names, light-equivalent values (soft ivory/paper surfaces, near-black text, same gold accents). Theme switch flips token values only.

### Semantic aliases (every component consumes these, never raw hex)
Background, Foreground, Surface-0..4, Surface-Overlay, Primary, Accent, Muted, Border, Ring, Success, Warning, Error, Elevation-0..4, On-* (text-on-fill) pairs. Success/warning/error stay semantically distinct colors (not gold).

### Legacy aliases (zero-break migration)
Existing `--color-brand*` names (`brandBg`, `brandSurface`, `brandDark`, `brandMuted`, `brandGold`, `brandGoldHover`, `brandBorder`) map to the new tokens so current pages keep rendering until restyled module-by-module.

## 4. Surface System (0–4 + overlay)
| Surface | Use |
|---|---|
| `surface-0` | Page background (obsidian) |
| `surface-1` | Cards, panels (carbon) |
| `surface-2` | Dropdowns, popovers, raised panels (graphite) |
| `surface-3` | Modals, dialogs (slate-tinted elevated) |
| `surface-4` | Floating elements (toasts, tooltips, command palette) |
| `surface-overlay` | Scrim behind modals/drawers, soft blur |

## 5. Elevation System (semantic, distinct from shadows)
Elevation is a *stacking + fill* concept, expressed as surface fill + subtle border + optional soft shadow — never as glow.
- `elevation-0` base, `elevation-1` card, `elevation-2` dropdown, `elevation-3` modal, `elevation-4` floating.
- Components use the semantic elevation token for their surface fill; shadow token only adds depth where the fill alone is insufficient.

## 6. Typography
- Display: **Bodoni Moda** (`--font-display`), replaces Playfair. Body: **Inter** (`--font-sans`).
- Scale (tokens, no random sizes): **Display XL, Display L, Display M, Heading, Title, Body, Small, Label, Caption.**
- Display serif reserved for selective display headlines; interface/tables/fields/dashboards use sans.
- Utility labels: body sans, uppercase, 0.70–0.75rem, 0.14–0.20em tracking.
- Editorial rhythm; intentional line breaks, composed sizes (not oversized by default).

## 7. Grid, Breakpoints & Layout
- **Breakpoints:** `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1440` (mobile-first min-width).
- **Container widths:** container **1440px**, content **1280px**, reading **720px**.
- **12-column grid** on desktop, consistent gutters; no ad-hoc spacing.
- Page rhythm tokens (see §16): hero / section / content spacing.

## 8. Spacing System
Tokens: **4, 8, 12, 16, 24, 32, 48, 64, 96, 128.** Every component consumes these tokens.

## 9. Radius
**6** (controls/inputs), **12** (media cards), **20** (large feature surfaces), **999** (pill only where a compact action genuinely calls for it). Restrained by default.

## 10. Shadows
`--shadow-xs / s / m / l` — very subtle; dark surfaces lean on contrast and elevation fill, not shadow. No strong/glowing shadows.

## 11. Borders
**Hairlines only — 1px, via opacity.** No thick borders.

## 12. Z-Index Scale
`--z-dropdown`, `--z-sticky`, `--z-overlay`, `--z-modal`, `--z-tooltip`, `--z-toast` — one source of truth; no magic numbers.

## 13. Iconography
**Lucide**, `strokeWidth 1.5`; 20px default, 24px hero, 16px inline; rounded appearance. No emojis-as-icons.

## 14. Image System
Standard treatments with consistent aspect ratios:
| Treatment | Aspect | Use |
|---|---|---|
| Editorial | 3:2 | Story/hero imagery |
| Product | 4:3 | Albums, objects |
| Texture | 4:5 (portrait) | Paper/cover/materials |
| Portrait | 3:4 | People/studio |
- Consistent grading: warm highlights, consistent contrast, subtle monochrome; radii 12–16px; no heavy shadows, no oversaturation.
- Always `object-fit: cover` with explicit aspect-ratio; `loading=lazy` offscreen, `priority` for hero.

## 15. Motion System
- **Durations:** Fast 150ms, Normal 250ms, Reveal 600ms, Page 900ms.
- **Easings:** `--ease-standard` (cubic-bezier(0.4,0,0.2,1)), `--ease-out` (cubic-bezier(0.16,1,0.3,1)) for reveals/entrances, `--ease-in-out` for page transitions.
- Reveal: fade + 16px translate, **once per viewport**, 600ms `--ease-out`. No bounce, no elastic.
- Hover: buttons 150ms, cards 150ms; image scale max **1.02**; no layout shift.
- **Respect `prefers-reduced-motion`:** disable parallax, 3D tilt, non-essential transitions; swap to instant/opacity-only.
- Use Framer Motion only for these meaningful motions.

## 16. Page Rhythm (consistency tokens)
- **Hero spacing:** 128px top/bottom (desktop), 96px (mobile) — generous.
- **Section spacing:** 96px vertical rhythm (desktop), 64px (mobile); adjacent sections at 48px.
- **Content spacing:** 24px gutters; 32px between blocks; reading measure 720px for prose.
- Enforced via spacing tokens; no per-page exceptions.

## 17. Header (redesign)
Transparent over hero → near-black blur on scroll → **height compresses 80px → 68px**. Centered navigation. **Gold underline animation** on active/hover. Single "Get started" CTA. **Remove decorative dots.** Mobile: full-screen/side-sheet drawer preserving every route.

## 18. Footer (redesign)
Editorial layout, huge whitespace, hairline dividers, luxury spacing. Logo lock-up, newsletter, navigation, policies, social, contact — **all existing information preserved**, only redesigned. Feels like the closing page of an album.

## 19. UI Primitives (restyle only; same API)
- **Button:** Primary = champagne gold fill, dark text, subtle inner highlight, hover lift 2px + slight shadow increase, **no glossy shine**. Secondary = hairline border, soft hover. Ghost = minimal. Same variants/sizes.
- **Input:** dark inset surface, label above, gold focus ring, accessible errors. Same API.
- **Modal:** editorial dark panel, soft backdrop blur, quiet, premium, no glow. Same API.
- **Card:** panel with hairline; types Feature/Media/Dashboard/Information all consuming shared tokens. Same API.

## 20. Component Tokens (inheriting global tokens)
Badge, Chip, Divider, Accordion, Tabs, Tooltip, Toast, Progress, Breadcrumb, Timeline, Avatar, **Skeletons, Tables, Pagination, Sidebar, Search, Command Palette, Status Badges, Notifications**, Empty States, Loading.

### State System (applies to all interactive components)
Complete state set: **default, hover, active, focus (visible ring), disabled, loading, success, error.** Each state consumes semantic tokens; loading keeps layout stable (no layout shift), success/error states stay distinct from brand gold.

## 21. Accessibility
- AA contrast (4.5:1 min body, 3:1 large/UI), visible keyboard focus (gold ring), **44×44px touch targets**.
- Keyboard navigation for all interactive surfaces; proper **ARIA** roles/labels; **heading hierarchy** (one h1/page, logical h2→h3 order); semantic HTML.
- Reduced-motion support; descriptive alt text; labels for every field; sticky headers + reflow on mobile — no hidden essential data/actions, no horizontal overflow.
- Focus order matches visual order.

## 22. Environment / Implementation Notes
- `globals.css` (46 lines, currently defines only `--color-brand*`) rebuilt as the canonical token layer; orphaned shadcn `var(--color-*)` refs in primitives now resolve via semantic aliases.
- `layout.tsx` swaps `Playfair_Display` → `Bodoni_Moda`.
- No dependency additions beyond what the project already has (Framer Motion, Lenis, Lucide all present).
- Preserve `outputFileTracingRoot` warnings as-is; no config changes.

## 23. Migration notes
- Legacy `brand*` tokens stay as aliases this module; page-level restyle (Modules 2–6) migrates utilities to semantic tokens.
- Do not proceed to Module 2 until Module 1 is complete, internally consistent, and every component consumes the new system.

## 24. Deliverables (this module produces)
1. Complete design token system (theme → semantic → component)
2. Global CSS foundation
3. Typography system
4. Color system (dark + light)
5. Surface + elevation systems
6. Motion system (durations + easings)
7. Grid/breakpoint/spacing/radius/shadow/border/z-index systems
8. Image system
9. Header redesign
10. Footer redesign
11. UI primitive restyling
12. Component tokens + state system
13. Accessibility foundation
14. Light/Dark theme architecture
15. Page rhythm guidelines
16. Migration notes
17. Implementation plan
# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.
>
> **Source of truth:** This file is reconciled to the canonical tokens in
> `src/app/globals.css` and `docs/design/09_Design_System.md`. If a value here
> ever disagrees with `globals.css`, the CSS token layer wins.

---

**Project:** Signature K
**Category:** Luxury/Premium Brand
**Mood:** luxury, minimal, editorial, cinematic

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Background (obsidian) | `#0B0B0B` | `--color-obsidian` |
| Surface (carbon) | `#141414` | `--color-surface-1` |
| Surface (graphite) | `#1D1D1D` | `--color-surface-2` |
| Primary / Accent (gold) | `#C9A86A` | `--color-gold` |
| Gold hover (antique) | `#A98243` | `--color-gold-antique` |
| Foreground (ivory) | `#F8F6F1` | `--color-ivory` |
| Muted (mist) | `#BCC3CB` | `--color-mist` |
| Border (hairline) | `rgba(248, 246, 241, 0.08)` | `--color-hairline` |
| Destructive | `#C96A6A` | `--color-error` |
| Ring | `#C9A86A` | `--color-ring` |

**Color Notes:** Black (`#0B0B0B`) & Gold (`#C9A86A`) luxury theme. Use gold sparingly
for accents/CTAs, ivory for primary text on dark surfaces.

### Typography

- **Display / Heading Font:** Playfair Display
- **Body Font:** Inter
- **Mood:** luxury, minimal, editorial, cinematic, sophisticated, refined
- **Google Fonts:** [Playfair Display + Inter](https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap');
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 2px 8px rgba(0,0,0,0.25)` | Subtle lift |
| `--shadow-md` | `0 4px 16px rgba(0,0,0,0.3)` | Cards, buttons |
| `--shadow-lg` | `0 12px 40px rgba(0,0,0,0.4)` | Modals, dropdowns |
| `--shadow-xl` | `0 12px 40px rgba(0,0,0,0.4)` | Hero images, featured cards |

---

## Component Specs

### Buttons

```css
/* Primary Button */
.btn-primary {
  background: #C9A86A;
  color: #0B0B0B;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}

.btn-primary:hover {
  background: #A98243;
  transform: translateY(-1px);
}

/* Secondary Button */
.btn-secondary {
  background: transparent;
  color: #F8F6F1;
  border: 1px solid rgba(248, 246, 241, 0.25);
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}
```

### Cards

```css
.card {
  background: #141414;
  border: 1px solid rgba(248, 246, 241, 0.08);
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: all 200ms ease;
  cursor: pointer;
}

.card:hover {
  border-color: rgba(201, 168, 106, 0.4);
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid rgba(248, 246, 241, 0.14);
  border-radius: 8px;
  font-size: 16px;
  background: #141414;
  color: #F8F6F1;
  transition: border-color 200ms ease;
}

.input:focus {
  border-color: #C9A86A;
  outline: none;
  box-shadow: 0 0 0 3px rgba(201, 168, 106, 0.2);
}
```

### Modals

```css
.modal-overlay {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal {
  background: #141414;
  border: 1px solid rgba(248, 246, 241, 0.08);
  border-radius: 16px;
  padding: 32px;
  box-shadow: var(--shadow-xl);
  max-width: 500px;
  width: 90%;
}
```

---

## Style Guidelines

**Style:** Editorial Luxury

**Keywords:** dark, gold accent, cinematic, minimal, refined, elegant, high-contrast, editorial

**Best For:** Premium photography studios, luxury brand experiences, portfolio showcases

**Key Effects:** Slow reveals (600ms), subtle gold hairlines, generous whitespace, cinematic imagery

### Page Pattern

**Pattern Name:** Portfolio Grid

- **Conversion Strategy:** Visuals first. Filter by category. Fast loading essential.
- **CTA Placement:** Project Card Hover + Footer Contact
- **Section Order:** 1. Hero (Name/Role), 2. Project Grid (Masonry), 3. About/Philosophy, 4. Contact

---

## Anti-Patterns (Do NOT Use)

- ❌ Cheap visuals
- ❌ Fast animations

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio (gold text on dark needs larger sizes)
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Text contrast 4.5:1 minimum (dark mode; light mode too)
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

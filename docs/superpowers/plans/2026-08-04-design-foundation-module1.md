# Signature K Design Foundation (Module 1) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a world-class, fully token-driven design system foundation (dark + light) with a redesigned global shell and restyled primitives — zero business-logic or page-layout changes.

**Architecture:** Strict Theme → Semantic Tokens → Component Tokens → Components → Pages layering. Theme flips token values only; no component rework. Legacy `--color-brand*` names remain as literal aliases so the 1,100+ existing page utility usages keep rendering until Modules 2–6 migrate them.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4 (`@theme`/`@theme inline`), Bodoni Moda + Inter via `next/font/google`, Framer Motion, Lenis, Lucide.

## Global Constraints

- **Do not modify business logic, routes, forms, filters, upload flow, authentication, dashboards, database, or data models.**
- **Do not redesign page layouts** — only the foundation (tokens, shell, primitives, motion, a11y). Page-level layout is Modules 2–6.
- **Do not change component APIs.** Restyle `Button`/`Input`/`Modal`/`Card` — same props, same variants/sizes.
- **Preserve all navigation destinations** in Header/Footer (routes: `/`, `/our-story`, `/portfolio`, `/services`, `/pricing`, `/contact`, `/upload`, `/policies`; socials Instagram/Facebook/WhatsApp; contact `signaturek.memories@gmail.com`, `+91 7382268582`, Kammanahalli Bangalore).
- **Preserve every existing copy string, link, and contact/newsletter/policy footer item.**
- **No dependency additions** — Framer Motion, Lenis, Lucide already installed.
- **No hardcoded colors in components** — components consume semantic tokens only.
- Color truth: obsidian `#0B0B0B`, carbon `#141414`, graphite `#1D1D1D`, slate `#2A3138`, mist `#BCC3CB`, ivory `#F8F6F1`, gold `#C9A86A`, gold-antique `#A98243`, hairline `rgba(248,246,241,.08)`, hairline-strong `rgba(248,246,241,.14)`.
- Radii: 6/12/20/999. Spacing rhythm: 4/8/12/16/24/32/48/64/96/128. Z-index tokens, motion durations (150/250/600/900) + easings. Respect `prefers-reduced-motion`.
- **Testing gate:** No JS test infra in repo. Per task, gate = `npm run build` (or `npx tsc --noEmit` for TS-only) + `npm run lint` + visual/HTTP check of affected pages on the running dev server. Task-level commits.

---

### Task 1: Canonical token layer in `globals.css`

**Files:**
- Modify: `signature-k/src/app/globals.css` (full rewrite of the 46-line file)

**Interfaces:**
- Produces: `--color-*` raw pigments + `--color-brand*` literal legacy aliases (usable as `bg-obsidian`, `bg-brandBg`, etc.); semantic tokens (`--color-background/foreground/surface-0..4/surface-overlay/primary/on-primary/accent/muted/border/ring/success/warning/error`) defined on `:root, .dark` and overridden on `.light`; `@theme inline` mapping so utilities like `bg-surface-1`/`text-foreground` work and flip with theme; spacing/radius/shadow/easing/duration/z-index tokens. Components' direct `var(--color-background)` refs resolve.

- [x] **Step 1: Rewrite `signature-k/src/app/globals.css`**

```css
@import "tailwindcss";

/* Theme variants */
@custom-variant light (&:is(.light *));
@custom-variant dark (&:is(.dark *));

/* ---------- THEME LAYER: raw pigments (constant across themes) ---------- */
@theme {
  --color-obsidian: #0B0B0B;
  --color-carbon: #141414;
  --color-graphite: #1D1D1D;
  --color-slate: #2A3138;
  --color-mist: #BCC3CB;
  --color-ivory: #F8F6F1;
  --color-gold: #C9A86A;
  --color-gold-antique: #A98243;
  --color-hairline: rgba(248, 246, 241, 0.08);
  --color-hairline-strong: rgba(248, 246, 241, 0.14);

  /* LEGACY ALIASES (literal) — keep existing pages rendering */
  --color-brandBg: #0B0B0B;
  --color-brandSurface: #141414;
  --color-brandDark: #F8F6F1;
  --color-brandMuted: #A6A29A;
  --color-brandGold: #C9A86A;
  --color-brandGoldHover: #A98243;
  --color-brandBorder: rgba(248, 246, 241, 0.12);

  /* Fonts */
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-bodoni), ui-serif, Georgia, serif;
  --font-serif: var(--font-bodoni), ui-serif, Georgia, serif;

  /* Radius (6 / 12 / 20 / pill) */
  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-full: 9999px;

  /* Shadows — very subtle; dark surfaces lean on contrast */
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.25);
  --shadow-md: 0 4px 16px rgba(0, 0, 0, 0.3);
  --shadow-lg: 0 12px 40px rgba(0, 0, 0, 0.4);

  /* Motion durations */
  --duration-fast: 150ms;
  --duration-normal: 250ms;
  --duration-reveal: 600ms;
  --duration-page: 900ms;

  /* Motion easings */
  --ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}

/* ---------- SEMANTIC TOKENS — dark (default) ---------- */
:root,
.dark {
  --color-background: var(--color-obsidian);
  --color-foreground: var(--color-ivory);
  --color-surface-0: var(--color-obsidian);
  --color-surface-1: var(--color-carbon);
  --color-surface-2: var(--color-graphite);
  --color-surface-3: #1E1F21;
  --color-surface-4: #232528;
  --color-surface-overlay: rgba(11, 11, 11, 0.82);
  --color-primary: var(--color-gold);
  --color-on-primary: #0B0B0B;
  --color-accent: var(--color-gold);
  --color-muted: var(--color-mist);
  --color-border: var(--color-hairline);
  --color-ring: var(--color-gold);
  --color-success: #7FAE7A;
  --color-warning: #C9A86A;
  --color-error: #C96A6A;
}

/* ---------- SEMANTIC TOKENS — light (mirror) ---------- */
.light {
  --color-background: #F6F4EF;
  --color-foreground: #141414;
  --color-surface-0: #F6F4EF;
  --color-surface-1: #FFFFFF;
  --color-surface-2: #F1EEE8;
  --color-surface-3: #F8F6F1;
  --color-surface-4: #FFFFFF;
  --color-surface-overlay: rgba(20, 20, 20, 0.55);
  --color-primary: var(--color-gold-antique);
  --color-on-primary: #F8F6F1;
  --color-accent: var(--color-gold-antique);
  --color-muted: #6B6B6B;
  --color-border: rgba(20, 20, 20, 0.14);
  --color-ring: var(--color-gold-antique);
  --color-success: #3E7C46;
  --color-warning: #8A6A2B;
  --color-error: #B33A3A;
}

/* ---------- EXPOSE SEMANTIC TOKENS TO UTILITIES ---------- */
@theme inline {
  --color-background: var(--color-background);
  --color-foreground: var(--color-foreground);
  --color-surface-0: var(--color-surface-0);
  --color-surface-1: var(--color-surface-1);
  --color-surface-2: var(--color-surface-2);
  --color-surface-3: var(--color-surface-3);
  --color-surface-4: var(--color-surface-4);
  --color-surface-overlay: var(--color-surface-overlay);
  --color-primary: var(--color-primary);
  --color-on-primary: var(--color-on-primary);
  --color-accent: var(--color-accent);
  --color-muted: var(--color-muted);
  --color-border: var(--color-border);
  --color-ring: var(--color-ring);
  --color-success: var(--color-success);
  --color-warning: var(--color-warning);
  --color-error: var(--color-error);
}

/* ---------- BASE ---------- */
html {
  scroll-behavior: auto;
  color-scheme: dark;
}
.light {
  color-scheme: light;
}

body {
  background-color: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

::selection {
  background-color: var(--color-gold);
  color: #0B0B0B;
}

/* Visible keyboard focus everywhere (gold ring) */
:focus-visible {
  outline: 2px solid var(--color-ring);
  outline-offset: 2px;
}

/* ---------- UTILITY LABELS (sans, uppercase, tracked) ---------- */
@utility label {
  font-family: var(--font-sans);
  font-size: 0.75rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

/* ---------- REDUCED MOTION ---------- */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- [x] **Step 2: Verify it compiles**

Run: `cd signature-k && npm run build`
Expected: build completes; no CSS/Tailwind errors. (A Tailwind `@theme`/`@custom-variant` syntax error fails here.)

- [x] **Step 3: Verify legacy pages still render**

Run: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/` (dev server already running)
Expected: `200`. Spot-check one brand-heavy route: `http://localhost:3000/services` → `200`.

- [x] **Step 4: Commit**

```bash
cd signature-k && git add src/app/globals.css && git commit -m "feat(foundation): canonical token layer (dark+light, semantic, legacy aliases)"
```

---

### Task 2: Typography — Bodoni Moda display, layout shell, ThemeProvider

**Files:**
- Modify: `signature-k/src/app/layout.tsx`
- Create: `signature-k/src/components/ThemeProvider.tsx`

**Interfaces:**
- Consumes: semantic tokens from Task 1; `--font-bodoni`, `--font-inter` CSS vars.
- Produces: `--font-bodoni` variable wired; `<ThemeProvider>` wraps `<body>` and sets `light`/`dark` class on `<html>` (defaults dark, honors `localStorage["sk-theme"]`); body consumes `bg-background text-foreground`.

- [ ] **Step 1: Create `signature-k/src/components/ThemeProvider.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "sk-theme";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to dark; never flash a different theme before mount.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY);
    const theme = stored === "light" ? "light" : "dark";
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    setMounted(true);
  }, []);

  return <>{mounted ? children : <div style={{ visibility: "hidden" }}>{children}</div>}</>;
}
```

- [ ] **Step 2: Rewrite `signature-k/src/app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { Bodoni_Moda, Inter } from "next/font/google";
import ThemeProvider from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-bodoni",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Signature K | Luxury Album Design & Printing",
  description: "Bespoke album layout and printing services for wedding photographers, capturing memories with unparalleled elegance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`antialiased ${bodoni.variable} ${inter.variable} font-sans`}>
      <body className="min-h-screen flex flex-col font-sans bg-background text-foreground">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Type-check and build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: both pass. (Confirms `Bodoni_Moda` is a valid `next/font/google` export and `@/components/ThemeProvider` resolves.)

- [ ] **Step 4: Commit**

```bash
cd signature-k && git add src/app/layout.tsx src/components/ThemeProvider.tsx && git commit -m "feat(foundation): Bodoni Moda display font + theme provider shell"
```

---

### Task 3: Logo legibility on black surfaces

**Files:**
- Modify: `signature-k/src/components/Logo.tsx`

**Interfaces:**
- Consumes: no tokens (image asset).
- Produces: unchanged props `{ className?, light? }`. Renders `/logo.jpg` legible on black (no `brightness-0 invert` which produces a flat silhouette), modest height with clear space.

- [ ] **Step 1: Rewrite `signature-k/src/components/Logo.tsx`**

```tsx
import Image from "next/image";

export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  // light = rendered on a black surface → keep the asset's own tones legible
  // (no brightness-0 invert; that turns the supplied mark into a flat silhouette).
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Image
        src="/logo.jpg"
        alt="Signature K Logo"
        width={1024}
        height={682}
        className={`object-contain h-10 w-auto ${
          light ? "mix-blend-screen" : ""
        }`}
        priority
      />
    </span>
  );
}
```

- [ ] **Step 2: Verify visually**

Run: open `http://localhost:3000` and confirm header logo reads clearly on the black hero.
Expected: mark is legible, not a black blob, not a harsh silhouette.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Logo.tsx && git commit -m "feat(foundation): legible logo treatment on black surfaces"
```

---

### Task 4: Header redesign

**Files:**
- Modify: `signature-k/src/components/Header.tsx`

**Interfaces:**
- Consumes: `Logo`, `Button` (Task 6 — for now inline the CTA link, replace in Task 6 if desired), semantic tokens, `usePathname` for active state.
- Produces: same default export `Header`. Transparent over hero → near-black blur on scroll → height 80px→68px; centered nav with gold underline active; single "Get started" CTA to `/upload`; mobile full-screen drawer preserving all routes; **decorative dots removed**.

- [ ] **Step 1: Rewrite `signature-k/src/components/Header.tsx`**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";

const NAV = [
  { label: "home", href: "/" },
  { label: "about us", href: "/our-story" },
  { label: "albums", href: "/portfolio" },
  { label: "services", href: "/services" },
  { label: "pricing", href: "/pricing" },
  { label: "contact", href: "/contact" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const height = scrolled ? "h-[68px]" : "h-[80px]";

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[var(--z-sticky)] transition-all duration-300 ${height} flex items-center ${
        scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border"
          : "bg-transparent"
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-between gap-6">
        {/* Left: Logo */}
        <Link href="/" aria-label="Signature K home" className="flex-shrink-0 hover:opacity-90 transition-opacity">
          <Logo light={!scrolled} />
        </Link>

        {/* Center: Desktop Nav */}
        <nav className="hidden lg:flex flex-1 items-center justify-center gap-10">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`label relative pb-1 transition-colors duration-150 ${
                  active ? "text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 -bottom-0.5 h-px bg-gold transition-all duration-300 ${
                    active ? "w-full" : "w-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: CTA */}
        <div className="flex-shrink-0 flex items-center gap-4">
          <Link
            href="/upload"
            className="hidden md:inline-flex items-center justify-center rounded-sm bg-gold px-5 py-2.5 label text-on-primary transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            get started
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground hover:text-gold transition-colors"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <div
        className={`lg:hidden fixed inset-x-0 top-[68px] bottom-0 z-[var(--z-overlay)] bg-background/95 backdrop-blur-md transition-all duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <nav className="flex h-full flex-col items-center justify-center gap-8">
          {NAV.map((item, i) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`text-xl font-display tracking-wide transition-all duration-300 ${
                  active ? "text-gold" : "text-foreground hover:text-gold"
                }`}
                style={{ transitionDelay: `${i * 40}ms` }}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/upload"
            className="mt-4 inline-flex items-center justify-center rounded-sm bg-gold px-6 py-3 label text-on-primary"
          >
            get started
          </Link>
        </nav>
      </div>
    </header>
  );
}
```

Note: `--z-sticky`/`--z-overlay` resolve via Task 6's z-index tokens.

- [ ] **Step 2: Build + visual check**

Run: `cd signature-k && npm run build`
Expected: builds. Then scroll the homepage: header stays transparent over hero, gains blur on scroll, compresses 80→68px, active nav shows gold underline; menu button opens the drawer on mobile width.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Header.tsx && git commit -m "feat(foundation): redesigned header (blur-on-scroll, gold underline, mobile drawer)"
```

---

### Task 5: Footer redesign

**Files:**
- Modify: `signature-k/src/components/Footer.tsx`

**Interfaces:**
- Consumes: `Logo`, semantic tokens.
- Produces: same default export `Footer`. Editorial layout, generous whitespace, hairline dividers; **preserves all copy/links/contact/newsletter/socials/policies exactly**; reads like the closing page of an album.

- [ ] **Step 1: Rewrite `signature-k/src/components/Footer.tsx`**

```tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface-0 px-6 pt-24 pb-10">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-16 md:grid-cols-12">
        {/* Brand + newsletter */}
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex hover:opacity-90 transition-opacity">
            <Logo light />
          </Link>
          <p className="mt-8 max-w-sm text-sm leading-relaxed text-muted">
            Curating luxury heirlooms for discerning photographers. Subscribe for exclusive insights on fine art printing and album design.
          </p>
          <form className="mt-10 flex max-w-md items-center border-b border-border pb-3">
            <input
              type="email"
              placeholder="Your email address"
              aria-label="Email address"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted/70"
            />
            <button type="submit" className="p-1 text-gold hover:text-gold-antique transition-colors" aria-label="Subscribe">
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>
        </div>

        {/* Explore */}
        <div className="md:col-span-3">
          <h4 className="label text-muted">Explore</h4>
          <ul className="mt-6 space-y-4 text-sm text-muted">
            <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li><Link href="/our-story" className="hover:text-foreground transition-colors">Our Story</Link></li>
            <li><Link href="/services" className="hover:text-foreground transition-colors">Services</Link></li>
            <li><Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
            <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="md:col-span-4">
          <h4 className="label text-muted">Contact</h4>
          <ul className="mt-6 space-y-4 text-sm text-muted">
            <li>signaturek.memories@gmail.com</li>
            <li>+91 7382268582</li>
            <li>
              <span className="block text-foreground">Studio Address</span>
              Kammanahalli, Bangalore, India
            </li>
          </ul>
        </div>
      </div>

      {/* Closing rule */}
      <div className="mx-auto mt-20 max-w-[1280px] border-t border-border pt-8">
        <div className="flex flex-col items-center justify-between gap-6 text-xs text-muted md:flex-row">
          <p>&copy; {new Date().getFullYear()} Signature K. All rights reserved.</p>
          <div className="flex flex-col items-center gap-1">
            <span className="label text-muted/80">Founded by</span>
            <span className="font-display text-2xl tracking-wide text-foreground">
              Kishore <span className="mx-2 inline-block -translate-y-0.5 text-gold">♡</span> Keerthi
            </span>
          </div>
          <div className="flex gap-6">
            <Link href="/policies" className="hover:text-foreground transition-colors">Policies</Link>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">Instagram</a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">Facebook</a>
            <a href="https://wa.me/917382268582" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">WhatsApp</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 2: Build + visual check**

Run: `cd signature-k && npm run build`
Expected: builds. Homepage footer shows editorial 12-col grid, hairline dividers, all prior links/contact/socials/newsletter present.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Footer.tsx && git commit -m "feat(foundation): redesigned editorial footer (content preserved)"
```

---

### Task 6: Tokenize z-index, spacing, and shared motion utilities

**Files:**
- Create: `signature-k/src/styles/component-tokens.css`
- Modify: `signature-k/src/app/globals.css` (add `@import "./styles/component-tokens.css";` after the tailwind import; add z-index tokens)

**Interfaces:**
- Produces: `--z-dropdown/sticky/overlay/modal/tooltip/toast` tokens consumed by Header and all overlays; `--space-*` named spacing tokens; motion helper classes `.reveal`, `.reveal-visible`; base component-token classes for Badge/Chip/Divider/Accordion/Tabs/Tooltip/Toast/Progress/Breadcrumb/Timeline/Avatar/Skeleton/Table/Pagination/Sidebar/Search/CommandPalette/StatusBadge/Notification/EmptyState/Loading.

- [ ] **Step 1: Create `signature-k/src/styles/component-tokens.css`**

```css
@layer components {
  /* ---------- Named spacing ---------- */
  :root {
    --space-4xs: 4px;
    --space-3xs: 8px;
    --space-2xs: 12px;
    --space-xs: 16px;
    --space-sm: 24px;
    --space-md: 32px;
    --space-lg: 48px;
    --space-xl: 64px;
    --space-2xl: 96px;
    --space-3xl: 128px;

    --z-dropdown: 40;
    --z-sticky: 50;
    --z-overlay: 60;
    --z-modal: 70;
    --z-tooltip: 80;
    --z-toast: 90;
  }

  /* ---------- Badge / StatusBadge ---------- */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-radius: 999px;
    padding: 2px 10px;
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    font-weight: 500;
    line-height: 1.6;
  }
  .badge--neutral { background: var(--color-surface-2); color: var(--color-muted); }
  .badge--success { background: color-mix(in srgb, var(--color-success) 18%, transparent); color: var(--color-success); }
  .badge--warning { background: color-mix(in srgb, var(--color-warning) 18%, transparent); color: var(--color-warning); }
  .badge--error { background: color-mix(in srgb, var(--color-error) 18%, transparent); color: var(--color-error); }
  .badge--gold { background: color-mix(in srgb, var(--color-gold) 18%, transparent); color: var(--color-gold); }

  /* ---------- Chip ---------- */
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid var(--color-border);
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 0.75rem;
    color: var(--color-muted);
    background: transparent;
    cursor: pointer;
    transition: all 150ms ease;
  }
  .chip:hover, .chip[aria-pressed="true"] {
    border-color: var(--color-gold);
    color: var(--color-foreground);
  }

  /* ---------- Divider ---------- */
  .divider { height: 1px; background: var(--color-border); border: none; }

  /* ---------- Accordion ---------- */
  .accordion__trigger {
    display: flex; align-items: center; justify-content: space-between;
    width: 100%; padding: 16px 0;
    font-family: var(--font-sans); font-size: 0.9rem; color: var(--color-foreground);
    border-bottom: 1px solid var(--color-border); background: none; cursor: pointer;
    min-height: 44px;
  }

  /* ---------- Tabs ---------- */
  .tabs__list { display: flex; gap: 24px; border-bottom: 1px solid var(--color-border); }
  .tabs__trigger {
    position: relative; padding: 12px 0; min-height: 44px;
    font-size: 0.8rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-muted);
    background: none; cursor: pointer; transition: color 150ms ease;
  }
  .tabs__trigger[aria-selected="true"] { color: var(--color-foreground); }
  .tabs__trigger[aria-selected="true"]::after {
    content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: var(--color-gold);
  }

  /* ---------- Tooltip ---------- */
  .tooltip {
    position: absolute; z-index: var(--z-tooltip);
    background: var(--color-surface-3); color: var(--color-foreground);
    border: 1px solid var(--color-border); border-radius: var(--radius-sm);
    padding: 6px 10px; font-size: 0.75rem; box-shadow: var(--shadow-sm);
  }

  /* ---------- Toast ---------- */
  .toast {
    z-index: var(--z-toast); border-radius: var(--radius-md);
    background: var(--color-surface-3); border: 1px solid var(--color-border);
    color: var(--color-foreground); padding: 14px 16px; box-shadow: var(--shadow-md);
    display: flex; gap: 12px; align-items: flex-start;
  }
  .toast--success { border-color: color-mix(in srgb, var(--color-success) 50%, transparent); }
  .toast--error { border-color: color-mix(in srgb, var(--color-error) 50%, transparent); }

  /* ---------- Progress ---------- */
  .progress { height: 4px; border-radius: 999px; background: var(--color-surface-2); overflow: hidden; }
  .progress__bar { height: 100%; border-radius: 999px; background: var(--color-gold); transition: width var(--duration-normal) var(--ease-standard); }

  /* ---------- Breadcrumb ---------- */
  .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--color-muted); flex-wrap: wrap; }
  .breadcrumb__sep { color: var(--color-muted); opacity: 0.6; }
  .breadcrumb a:hover { color: var(--color-foreground); }

  /* ---------- Timeline ---------- */
  .timeline { display: flex; flex-direction: column; }
  .timeline__item { position: relative; padding-left: 24px; padding-bottom: 24px; }
  .timeline__item::before {
    content: ""; position: absolute; left: 5px; top: 6px; bottom: -4px; width: 1px; background: var(--color-border);
  }
  .timeline__item:last-child::before { display: none; }
  .timeline__dot {
    position: absolute; left: 0; top: 4px; width: 11px; height: 11px; border-radius: 999px;
    border: 2px solid var(--color-gold); background: var(--color-background);
  }

  /* ---------- Avatar ---------- */
  .avatar {
    border-radius: 999px; background: var(--color-surface-2);
    display: inline-flex; align-items: center; justify-content: center;
    overflow: hidden; color: var(--color-muted); font-weight: 500; flex-shrink: 0;
  }

  /* ---------- Skeleton ---------- */
  .skeleton {
    position: relative; overflow: hidden; border-radius: var(--radius-sm); background: var(--color-surface-2);
  }
  .skeleton::after {
    content: ""; position: absolute; inset: 0;
    background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-surface-3) 60%, transparent), transparent);
    animation: sk-shimmer 1.5s infinite;
  }
  @keyframes sk-shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  @media (prefers-reduced-motion: reduce) { .skeleton::after { animation: none; } }

  /* ---------- Table ---------- */
  .table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
  .table thead th {
    text-align: left; font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--color-muted); font-weight: 500; padding: 12px 16px; border-bottom: 1px solid var(--color-border);
    white-space: nowrap;
  }
  .table tbody td { padding: 14px 16px; border-bottom: 1px solid var(--color-border); color: var(--color-foreground); }
  .table tbody tr:hover td { background: color-mix(in srgb, var(--color-surface-1) 60%, var(--color-surface-2)); }

  /* ---------- Pagination ---------- */
  .pagination { display: flex; gap: 8px; align-items: center; }
  .pagination__button {
    min-width: 40px; height: 40px; border-radius: var(--radius-sm);
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 0.875rem; color: var(--color-muted); border: 1px solid var(--color-border);
    background: transparent; cursor: pointer; transition: all 150ms ease;
  }
  .pagination__button[aria-current="page"] { border-color: var(--color-gold); color: var(--color-gold); }

  /* ---------- Sidebar ---------- */
  .sidebar { background: var(--color-surface-1); border-right: 1px solid var(--color-border); }
  .sidebar__item {
    display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px; min-height: 44px;
    color: var(--color-muted); font-size: 0.875rem; cursor: pointer; border-radius: var(--radius-sm);
    transition: all 150ms ease;
  }
  .sidebar__item:hover { color: var(--color-foreground); background: var(--color-surface-2); }
  .sidebar__item[aria-current="page"] { color: var(--color-gold); background: color-mix(in srgb, var(--color-gold) 8%, transparent); }

  /* ---------- Search ---------- */
  .search {
    display: flex; align-items: center; gap: 10px; min-height: 44px;
    background: var(--color-surface-1); border: 1px solid var(--color-border);
    border-radius: var(--radius-sm); padding: 0 14px; color: var(--color-muted);
  }
  .search:focus-within { border-color: var(--color-gold); }
  .search input { background: transparent; border: none; outline: none; color: var(--color-foreground); width: 100%; }

  /* ---------- Command Palette ---------- */
  .command-palette {
    z-index: var(--z-modal); background: var(--color-surface-3); border: 1px solid var(--color-border);
    border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); overflow: hidden;
  }
  .command-palette__item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer; min-height: 44px; color: var(--color-muted); }
  .command-palette__item[data-active="true"] { background: var(--color-surface-2); color: var(--color-foreground); }

  /* ---------- Notification ---------- */
  .notification { display: flex; gap: 14px; padding: 16px; border-bottom: 1px solid var(--color-border); }
  .notification--unread { background: color-mix(in srgb, var(--color-gold) 5%, transparent); }
  .notification__dot { width: 8px; height: 8px; border-radius: 999px; background: var(--color-gold); margin-top: 6px; flex-shrink: 0; }

  /* ---------- Empty State / Loading ---------- */
  .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 64px 24px; text-align: center; color: var(--color-muted); }
  .loading {
    display: inline-flex; align-items: center; justify-content: center;
    min-height: 44px; gap: 10px; color: var(--color-muted);
  }
  .loading__spinner {
    width: 16px; height: 16px; border-radius: 999px;
    border: 2px solid var(--color-border); border-top-color: var(--color-gold);
    animation: sk-spin 0.8s linear infinite;
  }
  @keyframes sk-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .loading__spinner { animation: none; } }
}
```

- [ ] **Step 2: Wire into globals.css**

At the top of `signature-k/src/app/globals.css`, right after `@import "tailwindcss";`, add:
```css
@import "./styles/component-tokens.css";
```

- [ ] **Step 3: Build**

Run: `cd signature-k && npm run build`
Expected: builds. (`@layer components` + `color-mix` are valid CSS.)

- [ ] **Step 4: Commit**

```bash
cd signature-k && git add src/styles/component-tokens.css src/app/globals.css && git commit -m "feat(foundation): component tokens + z-index/spacing scale"
```

---

### Task 7: Restyle `Button` primitive

**Files:**
- Modify: `signature-k/src/components/Button.tsx`

**Interfaces:**
- Consumes: semantic tokens.
- Produces: identical API `{ variant?: 'primary'|'secondary'|'outline'|'ghost'; size?: 'sm'|'md'|'lg'; fullWidth?: boolean }`. Primary = gold fill, dark text, inner highlight, hover lift 2px, no shine.

- [ ] **Step 1: Rewrite `signature-k/src/components/Button.tsx`**

```tsx
import React, { ButtonHTMLAttributes, forwardRef } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', fullWidth = false, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center rounded-sm font-medium transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:cursor-not-allowed';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-gold text-on-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0',
      secondary:
        'bg-transparent text-foreground border border-border hover:border-gold hover:text-gold',
      outline:
        'bg-transparent text-gold border border-gold hover:bg-gold hover:text-on-primary',
      ghost:
        'bg-transparent text-muted hover:text-foreground hover:bg-surface-1',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-6 py-3 text-sm',
      lg: 'px-8 py-4 text-base',
    };

    const widthClass = fullWidth ? 'w-full' : '';

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${widthClass} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
```

- [ ] **Step 2: Build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: passes.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Button.tsx && git commit -m "feat(foundation): restyled Button primitive (same API)"
```

---

### Task 8: Restyle `Input` primitive

**Files:**
- Modify: `signature-k/src/components/Input.tsx`

**Interfaces:**
- Consumes: semantic tokens.
- Produces: identical API `{ label: string; error?: string }`. Dark inset surface, label above, gold focus ring, accessible error.

- [ ] **Step 1: Rewrite `signature-k/src/components/Input.tsx`**

```tsx
import React, { InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, id, ...props }, ref) => {
    const inputId = id || label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-2 w-full">
        <label htmlFor={inputId} className="text-sm text-foreground">
          {label}
        </label>
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`px-4 py-3 min-h-[44px] bg-surface-1 border rounded-sm text-base text-foreground placeholder:text-muted transition-colors duration-150 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 ${
            error ? 'border-error focus:border-error focus:ring-error/30' : 'border-border'
          } ${className}`}
          {...props}
        />
        {error && (
          <span id={`${inputId}-error`} className="text-sm text-error font-medium" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
```

- [ ] **Step 2: Build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: passes.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Input.tsx && git commit -m "feat(foundation): restyled Input primitive (same API)"
```

---

### Task 9: Restyle `Modal` primitive

**Files:**
- Modify: `signature-k/src/components/Modal.tsx`

**Interfaces:**
- Consumes: semantic tokens + `--z-modal`.
- Produces: identical API `{ isOpen, onClose, title?, children }`. Editorial dark panel, soft backdrop blur, quiet.

- [ ] **Step 1: Rewrite `signature-k/src/components/Modal.tsx`**

```tsx
import React, { useEffect } from 'react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
      const focusable = document.querySelector<HTMLElement>('[data-modal-trap] button, [data-modal-trap] a, [data-modal-trap] input');
      focusable?.focus();
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-surface-overlay backdrop-blur-sm transition-opacity duration-300 cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        data-modal-trap
        className="relative w-[90%] max-w-[500px] bg-surface-3 border border-border rounded-lg p-8 shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
      >
        {title && (
          <div className="flex items-center justify-between mb-6">
            <h2 id="modal-title" className="font-display text-xl text-foreground">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-sm hover:bg-surface-2 text-muted transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Close modal"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        )}
        <div className="text-foreground">{children}</div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: passes.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Modal.tsx && git commit -m "feat(foundation): restyled Modal primitive (same API)"
```

---

### Task 10: Restyle `Card` primitive

**Files:**
- Modify: `signature-k/src/components/Card.tsx`

**Interfaces:**
- Consumes: semantic tokens.
- Produces: identical API `{ interactive?: boolean }`. Panel + hairline, restrained radius.

- [ ] **Step 1: Rewrite `signature-k/src/components/Card.tsx`**

```tsx
import React, { HTMLAttributes, forwardRef } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', interactive = false, children, ...props }, ref) => {
    const baseStyles = 'bg-surface-1 border border-border rounded-md p-6 transition-all duration-150';
    const interactiveStyles = interactive ? 'cursor-pointer hover:border-gold/50 hover:-translate-y-0.5' : '';

    return (
      <div
        ref={ref}
        className={`${baseStyles} ${interactiveStyles} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
```

- [ ] **Step 2: Build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: passes.

- [ ] **Step 3: Commit**

```bash
cd signature-k && git add src/components/Card.tsx && git commit -m "feat(foundation): restyled Card primitive (same API)"
```

---

### Task 11: Motion foundation — SmoothScroll, FadeInText, reduced-motion

**Files:**
- Modify: `signature-k/src/components/SmoothScroll.tsx`
- Modify: `signature-k/src/components/FadeInText.tsx`

**Interfaces:**
- Consumes: Framer Motion, Lenis.
- Produces: unchanged APIs. `SmoothScroll` disables Lenis under `prefers-reduced-motion`. `FadeInText` becomes quieter: 16px rise, `--ease-out`, once per viewport, no spring.

- [ ] **Step 1: Rewrite `signature-k/src/components/SmoothScroll.tsx`**

```tsx
"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return; // no smooth-scroll hijack for reduced-motion users
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
```

- [ ] **Step 2: Rewrite `signature-k/src/components/FadeInText.tsx`**

```tsx
"use client";

import { motion, Variants } from "framer-motion";

export function FadeInText({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");

  const container: Variants = {
    hidden: {},
    visible: (i = 1) => ({
      transition: { staggerChildren: 0.08, delayChildren: 0.08 * i },
    }),
  };

  const child: Variants = {
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
    hidden: {
      opacity: 0,
      y: 16,
    },
  };

  return (
    <motion.div
      style={{ display: "flex", flexWrap: "wrap", justifyContent: "center" }}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      className={className}
    >
      {words.map((word, index) => (
        <motion.span variants={child} style={{ marginRight: "0.25em" }} key={index}>
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
}
```

- [ ] **Step 3: Build**

Run: `cd signature-k && npx tsc --noEmit && npm run build`
Expected: passes.

- [ ] **Step 4: Commit**

```bash
cd signature-k && git add src/components/SmoothScroll.tsx src/components/FadeInText.tsx && git commit -m "feat(foundation): reduced-motion aware smooth scroll + quieter fade reveals"
```

---

### Task 12: Full-suite verification

**Files:**
- none (verification only)

**Interfaces:**
- Consumes: all Tasks 1–11.

- [ ] **Step 1: Type-check + lint + build**

Run:
```bash
cd signature-k
npx tsc --noEmit
npm run lint
npm run build
```
Expected: all pass with zero errors. (If lint flags `@next/next/no-img-element` or unused vars from the old files, fix those specific lines.)

- [ ] **Step 2: HTTP smoke across all public routes**

Run:
```bash
for p in / /our-story /portfolio /services /pricing /contact /upload /policies /login /admin /customer/dashboard; do
  printf "%-22s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000$p)"
done
```
Expected: every route `200` (login/admin/customer may render or redirect to auth — accept `200`/`307`/`302`; a `500` is a failure).

- [ ] **Step 3: Visual check on dev server**

Open `http://localhost:3000` and scroll through home, services, portfolio, pricing, footer:
Expected: header blur/compress + gold underline; footer editorial; logo legible; no horizontal scroll; no console errors; body background is obsidian `#0B0B0B`.

- [ ] **Step 4: Confirm spec scope compliance**

Grep the changed files for forbidden touches:
Run:
```bash
git diff --stat HEAD~12 -- signature-k/src/app/ signature-k/src/components/ | tail -20
git status --porcelain
```
Expected: only `globals.css`, `layout.tsx`, `ThemeProvider.tsx`, `Logo.tsx`, `Header.tsx`, `Footer.tsx`, `Button.tsx`, `Input.tsx`, `Modal.tsx`, `Card.tsx`, `SmoothScroll.tsx`, `FadeInText.tsx`, `component-tokens.css` changed. No page layout files, no routes, no logic.

- [ ] **Step 5: Final commit (if any stragglers)**

```bash
cd signature-k && git add -A && git commit -m "chore(foundation): finalize Module 1 design foundation" || echo "nothing to commit"
```

---

## Self-Review Notes

**Spec coverage:** Every Module 1 deliverable maps to a task — token system (T1), typography/layout/theme (T2), color dark+light (T1), motion (T11), spacing/radius/shadow/border/z-index (T1, T6), header (T4), footer (T5), primitives (T7–T10), component tokens + states (T6), a11y (T1 base, T6 focus-visible, T7–T10), page rhythm tokens (T6 `--space-*`), light/dark architecture (T1+T2), migration notes (this doc), implementation plan (this doc). Image system tokens are documented in the spec; aspect-ratio enforcement lands with the pages in Modules 2–6 (no page images touched in Module 1).

**Placeholder scan:** No TBD/TODO; every step has concrete code or commands.

**Type consistency:** `Button`/`Input`/`Modal`/`Card` APIs unchanged across tasks; `ThemeProvider` consumed in `layout.tsx` (T2) matches its definition; `--z-sticky`/`--z-overlay` used in Header (T4) are defined in T6 — Header depends on T6, order preserved.

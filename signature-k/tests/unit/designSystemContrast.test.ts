import { describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

type RGB = [number, number, number];
type RGBA = [number, number, number, number];

function parseColor(raw: string): RGBA {
  const clean = raw.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (clean.startsWith('#')) {
    const hex = clean.slice(1);
    const num = parseInt(hex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 1];
  }
  const rgbaMatch = clean.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i
  );
  if (rgbaMatch) {
    return [
      Number(rgbaMatch[1]),
      Number(rgbaMatch[2]),
      Number(rgbaMatch[3]),
      rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1,
    ];
  }
  throw new Error(`Unsupported color token value: ${raw}`);
}

/** Porter-Duff source-over alpha compositing of translucent foreground over opaque backdrop. */
function compositeOver(fg: RGBA, bg: RGB): RGB {
  const a = fg[3];
  return [
    fg[0] * a + bg[0] * (1 - a),
    fg[1] * a + bg[1] * (1 - a),
    fg[2] * a + bg[2] * (1 - a),
  ];
}

function getLuminance([r, g, b]: RGB): number {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    const s = val / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function calculateContrastRgb(c1: RGB, c2: RGB): number {
  const l1 = getLuminance(c1);
  const l2 = getLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function calculateContrast(color1: string, color2: string): number {
  const [r1, g1, b1] = parseColor(color1);
  const [r2, g2, b2] = parseColor(color2);
  return calculateContrastRgb([r1, g1, b1], [r2, g2, b2]);
}

function parseTokenBlock(css: string, selectorRegex: RegExp): Record<string, string> {
  const match = css.match(selectorRegex);
  if (!match) throw new Error(`Could not match token block for ${selectorRegex}`);
  const block = match[1];
  const tokens: Record<string, string> = {};
  const lineRegex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m: RegExpExecArray | null;
  while ((m = lineRegex.exec(block)) !== null) {
    tokens[m[1]] = m[2].replace(/\/\*[\s\S]*?\*\//g, '').trim();
  }
  return tokens;
}

const tokensPath = path.resolve(__dirname, '../../src/styles/tokens.css');
const tokensCss = fs.readFileSync(tokensPath, 'utf8');
const darkTokens = parseTokenBlock(tokensCss, /:root,\s*\.dark\s*\{([\s\S]*?)\n\}/);
const lightTokens = parseTokenBlock(tokensCss, /\.light\s*\{([\s\S]*?)\n\}/);

describe('Design System: WCAG Contrast & Color Tokens Hardening', () => {
  describe('Dark Theme (Warm Obsidian Canvas)', () => {
    const canvas = darkTokens['--surface-canvas'];

    it('validates --ink-primary against canvas meets WCAG AAA (>= 7:1)', () => {
      const contrast = calculateContrast(darkTokens['--ink-primary'], canvas);
      expect(contrast).toBeGreaterThanOrEqual(7.0);
    });

    it('validates --ink-secondary and --ink-muted against canvas meet WCAG AA (>= 4.5:1)', () => {
      expect(calculateContrast(darkTokens['--ink-secondary'], canvas)).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(darkTokens['--ink-muted'], canvas)).toBeGreaterThanOrEqual(4.5);
    });

    it('validates --accent-signature against canvas meets WCAG AA (>= 4.5:1)', () => {
      const contrast = calculateContrast(darkTokens['--accent-signature'], canvas);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });

    it('validates --ink-on-accent on dark gold CTA (#C9A86A) meets WCAG AAA (>= 7:1)', () => {
      const contrast = calculateContrast(
        darkTokens['--ink-on-accent'],
        darkTokens['--accent-signature']
      );
      expect(contrast).toBeGreaterThanOrEqual(7.0);

      // Verify old light ink #FAF9F6 on gold CTA failed
      expect(calculateContrast('#FAF9F6', darkTokens['--accent-signature'])).toBeLessThan(3.0);
    });
  });

  describe('Light Theme (Paper Mirror / Archival Bone)', () => {
    const canvasLight = lightTokens['--surface-canvas'];
    const galleryLight = lightTokens['--surface-gallery'];

    it('validates light --ink-primary against bone canvas and gallery meets WCAG AAA (>= 7:1)', () => {
      expect(calculateContrast(lightTokens['--ink-primary'], canvasLight)).toBeGreaterThanOrEqual(7.0);
      expect(calculateContrast(lightTokens['--ink-primary'], galleryLight)).toBeGreaterThanOrEqual(7.0);
    });

    it('validates light --ink-muted (#6B6760) meets WCAG AA (>= 4.5:1) on gallery surface', () => {
      expect(calculateContrast(lightTokens['--ink-muted'], canvasLight)).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(lightTokens['--ink-muted'], galleryLight)).toBeGreaterThanOrEqual(4.5);

      // Previous token #736F68 failed on gallery surface (< 4.5:1)
      expect(calculateContrast('#736F68', galleryLight)).toBeLessThan(4.5);
    });

    it('validates --accent-signature-text (#83612B) meets WCAG AA (>= 4.5:1) on both light surfaces', () => {
      expect(calculateContrast(lightTokens['--accent-signature-text'], canvasLight)).toBeGreaterThanOrEqual(4.5);
      expect(calculateContrast(lightTokens['--accent-signature-text'], galleryLight)).toBeGreaterThanOrEqual(4.5);

      // Non-text UI accent #A98243 clears >= 3.0:1 boundary on bone and gallery
      expect(calculateContrast(lightTokens['--accent-signature'], canvasLight)).toBeGreaterThanOrEqual(3.0);
      expect(calculateContrast(lightTokens['--accent-signature'], galleryLight)).toBeGreaterThanOrEqual(3.0);
    });

    it('validates light-mode primary CTA (#09090B on #A98243) meets WCAG AA (>= 4.5:1) and >= 3:1 edge boundary', () => {
      const textOnCtaContrast = calculateContrast(
        lightTokens['--ink-on-accent'],
        lightTokens['--accent-signature']
      );
      // #09090B on #A98243 is ~5.74:1 (WCAG AA)
      expect(textOnCtaContrast).toBeGreaterThanOrEqual(4.5);

      // #A98243 fill vs #F8F6F0 canvas (~3.21:1) and #F1EEE6 gallery (~3.00:1) clears 3:1 non-text UI boundary
      expect(calculateContrast(lightTokens['--accent-signature'], canvasLight)).toBeGreaterThanOrEqual(3.0);
      expect(calculateContrast(lightTokens['--accent-signature'], galleryLight)).toBeGreaterThanOrEqual(3.0);
    });
  });

  describe('Editorial Pigment & Alpha-Composited Glass Tokens (Batch 1)', () => {
    it('validates --ink-on-mat-taupe on --surface-mat-taupe meets WCAG AAA (>= 7:1)', () => {
      const contrast = calculateContrast(
        darkTokens['--ink-on-mat-taupe'],
        darkTokens['--surface-mat-taupe']
      );
      expect(contrast).toBeGreaterThanOrEqual(7.0);
    });

    it('validates --ink-on-mat-sage on --surface-mat-sage meets WCAG AAA (>= 7:1)', () => {
      const contrast = calculateContrast(
        darkTokens['--ink-on-mat-sage'],
        darkTokens['--surface-mat-sage']
      );
      expect(contrast).toBeGreaterThanOrEqual(7.0);
    });

    it('validates dark --ink-primary (#FAF9F6) on alpha-composited --surface-glass-dark over #09090B meets WCAG AAA (>= 7:1)', () => {
      const canvasRgb = parseColor(darkTokens['--surface-canvas']).slice(0, 3) as RGB;
      const glassRgba = parseColor(darkTokens['--surface-glass-dark']);
      const compositedGlass = compositeOver(glassRgba, canvasRgb);
      const inkRgb = parseColor(darkTokens['--ink-primary']).slice(0, 3) as RGB;

      expect(calculateContrastRgb(inkRgb, compositedGlass)).toBeGreaterThanOrEqual(7.0);
    });

    it('validates light --ink-primary (#121214) on alpha-composited --surface-glass-light over #F8F6F0 meets WCAG AAA (>= 7:1)', () => {
      const canvasRgb = parseColor(lightTokens['--surface-canvas']).slice(0, 3) as RGB;
      const glassRgba = parseColor(darkTokens['--surface-glass-light']);
      const compositedGlass = compositeOver(glassRgba, canvasRgb);
      const inkRgb = parseColor(lightTokens['--ink-primary']).slice(0, 3) as RGB;

      expect(calculateContrastRgb(inkRgb, compositedGlass)).toBeGreaterThanOrEqual(7.0);
    });
  });

  describe('Alpha-Composited Semantic Status Tokens (Real tokens.css RGBA over Canvas & Gallery)', () => {
    const statusKeys = ['info', 'success', 'warning', 'danger', 'neutral'] as const;

    it('validates Dark theme alpha-composited status fg over both --surface-canvas and --surface-gallery (>= 4.5:1)', () => {
      const canvasRgb = parseColor(darkTokens['--surface-canvas']).slice(0, 3) as RGB;
      const galleryRgb = parseColor(darkTokens['--surface-gallery']).slice(0, 3) as RGB;

      for (const key of statusKeys) {
        const bgRgba = parseColor(darkTokens[`--status-${key}-bg`]);
        const fgRgb = parseColor(darkTokens[`--status-${key}-fg`]).slice(0, 3) as RGB;

        const overCanvas = compositeOver(bgRgba, canvasRgb);
        const overGallery = compositeOver(bgRgba, galleryRgb);

        expect(
          calculateContrastRgb(fgRgb, overCanvas),
          `Dark --status-${key}-fg over composited canvas failed WCAG AA`
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          calculateContrastRgb(fgRgb, overGallery),
          `Dark --status-${key}-fg over composited gallery failed WCAG AA`
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('validates Light theme (Paper Mirror) alpha-composited status fg over --surface-canvas and --surface-gallery (>= 4.5:1)', () => {
      const canvasRgb = parseColor(lightTokens['--surface-canvas']).slice(0, 3) as RGB;
      const galleryRgb = parseColor(lightTokens['--surface-gallery']).slice(0, 3) as RGB;

      for (const key of statusKeys) {
        const bgRgba = parseColor(lightTokens[`--status-${key}-bg`]);
        const fgRgb = parseColor(lightTokens[`--status-${key}-fg`]).slice(0, 3) as RGB;

        const overCanvas = compositeOver(bgRgba, canvasRgb);
        const overGallery = compositeOver(bgRgba, galleryRgb);

        expect(
          calculateContrastRgb(fgRgb, overCanvas),
          `Light --status-${key}-fg over composited canvas failed WCAG AA`
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          calculateContrastRgb(fgRgb, overGallery),
          `Light --status-${key}-fg over composited gallery failed WCAG AA`
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  });

  describe('Design Token File Structure & Zero-Pill Discipline', () => {
    const componentTokensPath = path.resolve(__dirname, '../../src/styles/component-tokens.css');
    const globalsPath = path.resolve(__dirname, '../../src/app/globals.css');

    it('contains all required semantic CSS custom properties in tokens.css', () => {
      expect(tokensCss).toContain('--ink-on-accent: #09090B');
      expect(tokensCss).toContain('--accent-signature-text: #C9A86A');
      expect(tokensCss).toContain('--surface-scrim: rgba(9, 9, 11, 0.75)');
      expect(tokensCss).toContain('--surface-glass-dark: rgba(18, 18, 21, 0.58)');
      expect(tokensCss).toContain('--border-glass-dark: rgba(250, 249, 246, 0.14)');
      expect(tokensCss).toContain('--surface-glass-light: rgba(248, 246, 240, 0.72)');
      expect(tokensCss).toContain('--border-glass-light: rgba(18, 18, 20, 0.10)');
      expect(tokensCss).toContain('--surface-mat-taupe: #B9AA95');
      expect(tokensCss).toContain('--ink-on-mat-taupe: #121214');
      expect(tokensCss).toContain('--surface-mat-sage: #374036');
      expect(tokensCss).toContain('--ink-on-mat-sage: #FAF9F6');
      expect(tokensCss).toContain('--surface-mat-umber: #241913');
      expect(tokensCss).toContain('--surface-mat-offset: #EAE5D9');
      expect(tokensCss).toContain('--status-info-fg');
      expect(tokensCss).toContain('--status-success-fg');
      expect(tokensCss).toContain('--status-warning-fg');
      expect(tokensCss).toContain('--status-danger-fg');
      expect(tokensCss).toContain('--status-neutral-fg');
      expect(tokensCss).toContain('--z-modal: 70');
      expect(tokensCss).toContain('--z-command: 80');
      expect(tokensCss).toContain('--space-3xs: 4px');
      expect(tokensCss).toContain('--space-2xs: 8px');
      expect(tokensCss).toContain('--space-1xs: 12px');
      expect(tokensCss).toContain('--ease-atelier: cubic-bezier(0.16, 1, 0.3, 1)');
    });

    it('enforces 2px tipped-in archival badge border radius in component-tokens.css', () => {
      const componentTokens = fs.readFileSync(componentTokensPath, 'utf8');
      expect(componentTokens).toContain('border-radius: 2px');
      expect(componentTokens).not.toContain('border-radius: 9999px');
      expect(componentTokens).not.toContain('rounded-full');
    });

    it('verifies Tailwind v4 theme inline config in globals.css maps variables correctly', () => {
      const globalsContent = fs.readFileSync(globalsPath, 'utf8');
      expect(globalsContent).toContain('--color-ink-on-accent: var(--ink-on-accent)');
      expect(globalsContent).toContain('--color-accent-signature-active: var(--accent-signature-active)');
      expect(globalsContent).toContain('--color-accent-signature-text: var(--accent-signature-text)');
      expect(globalsContent).toContain('--color-surface-scrim: var(--surface-scrim)');
      expect(globalsContent).toContain('--color-surface-glass-dark: var(--surface-glass-dark)');
      expect(globalsContent).toContain('--color-border-glass-dark: var(--border-glass-dark)');
      expect(globalsContent).toContain('--color-surface-glass-light: var(--surface-glass-light)');
      expect(globalsContent).toContain('--color-border-glass-light: var(--border-glass-light)');
      expect(globalsContent).toContain('--color-surface-mat-taupe: var(--surface-mat-taupe)');
      expect(globalsContent).toContain('--color-ink-on-mat-taupe: var(--ink-on-mat-taupe)');
      expect(globalsContent).toContain('--color-surface-mat-sage: var(--surface-mat-sage)');
      expect(globalsContent).toContain('--color-ink-on-mat-sage: var(--ink-on-mat-sage)');
      expect(globalsContent).toContain('--color-surface-mat-umber: var(--surface-mat-umber)');
      expect(globalsContent).toContain('--color-surface-mat-offset: var(--surface-mat-offset)');
      expect(globalsContent).toContain('--color-status-success-fg: var(--status-success-fg)');
      expect(globalsContent).toContain('font-optical-sizing: auto');
    });
  });

  describe('Component Architectural Guardrails & Focus/Touch Targets', () => {
    it('verifies Button.tsx uses text-ink-on-accent, crisp edge border, and solid focus-visible indicator', () => {
      const buttonPath = path.resolve(__dirname, '../../src/components/Button.tsx');
      const content = fs.readFileSync(buttonPath, 'utf8');

      expect(content).toContain('text-ink-on-accent');
      expect(content).toContain('border-accent-signature-active/40');
      expect(content).toContain('rounded-[2px]');
      expect(content).toContain('focus-visible:outline-accent-signature');
      expect(content).toContain('motion-reduce:transform-none');
      expect(content).not.toContain('rounded-full');
    });

    it('verifies Input.tsx enforces 44px minimum touch target and tabular-nums', () => {
      const inputPath = path.resolve(__dirname, '../../src/components/Input.tsx');
      const content = fs.readFileSync(inputPath, 'utf8');

      expect(content).toContain('min-h-[44px]');
      expect(content).toContain('tabular-nums');
      expect(content).toContain('rounded-[2px]');
      expect(content).toContain('focus-visible:outline-accent-signature');
      expect(content).toContain('text-status-danger-fg');
    });

    it('verifies Card.tsx and Flipbook.tsx do not clip focus-visible outlines and keep 44px arrow controls', () => {
      const cardPath = path.resolve(__dirname, '../../src/components/Card.tsx');
      const cardContent = fs.readFileSync(cardPath, 'utf8');
      expect(cardContent).toContain('overflow-visible');
      expect(cardContent).toContain('focus-visible:outline-offset-2');

      const flipbookPath = path.resolve(__dirname, '../../src/components/Flipbook.tsx');
      const flipbookContent = fs.readFileSync(flipbookPath, 'utf8');
      expect(flipbookContent).toContain('overflow-visible');
      expect(flipbookContent).toContain('min-w-[44px] min-h-[44px]');
      expect(flipbookContent).not.toContain('rounded-full');
    });

    it('verifies Modal.tsx and CommandPalette.tsx use surface-scrim and focus trapping', () => {
      const modalPath = path.resolve(__dirname, '../../src/components/Modal.tsx');
      const modalContent = fs.readFileSync(modalPath, 'utf8');
      expect(modalContent).toContain('bg-surface-scrim');
      expect(modalContent).toContain('previousFocusRef');
      expect(modalContent).toContain('motion-reduce:animate-none');

      const palettePath = path.resolve(__dirname, '../../src/components/CommandPalette.tsx');
      const paletteContent = fs.readFileSync(palettePath, 'utf8');
      expect(paletteContent).toContain('bg-surface-scrim');
      expect(paletteContent).toContain('z-[var(--z-command)]');
      expect(paletteContent).toContain('rounded-[2px]');
    });
  });
});

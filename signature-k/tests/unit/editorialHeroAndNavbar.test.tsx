import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import * as fs from 'fs';
import * as path from 'path';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    priority,
    fill,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    priority?: boolean;
    fill?: boolean;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      data-priority={priority ? 'true' : undefined}
      data-fill={fill ? 'true' : undefined}
      {...rest}
    />
  ),
}));

import { PreferencesProvider } from '@/components/PreferencesProvider';
import {
  AtelierNavbar,
  triggerCommandPaletteShortcut,
} from '@/components/editorial/AtelierNavbar';
import { MonographHero } from '@/components/editorial/MonographHero';
import {
  buildPricingConfiguratorHref,
  estimateQuickConfigureTotal,
  HERO_ALBUM_SIZES,
  HERO_TRUST_MARKERS,
} from '@/components/editorial/heroConfig';

describe('Editorial AtelierNavbar & MonographHero (Batch 2)', () => {
  describe('AtelierNavbar', () => {
    it('renders announcement prop link, split desktop links, [ S | K ] monogram, ⌘K trigger, and Commission CTA', () => {
      const customAnnouncement = 'Now booking Autumn 2027 heirloom commissions';
      const html = renderToStaticMarkup(
        <AtelierNavbar announcement={customAnnouncement} announcementHref="/pricing" />
      );

      expect(html).toContain(customAnnouncement);
      expect(html).toContain('href="/pricing"');
      expect(html).toContain('Editions');
      expect(html).toContain('Portfolio');
      expect(html).toContain('Process');
      expect(html).toContain('Packages');
      expect(html).toContain('Journal');
      expect(html).toContain('Client Portal');
      expect(html).toContain('Signature K — Return to Atelier Home');
      expect(html).toContain('⌘K');
      expect(html).toContain('Commission');
      expect(html).toContain('data-polarity="dark-hero"');
      expect(html).not.toContain('rounded-full');
    });

    it('omits announcement strip when announcement prop is null', () => {
      const html = renderToStaticMarkup(<AtelierNavbar announcement={null} />);
      expect(html).not.toContain('data-testid="atelier-announcement"');
    });

    it('dispatches Cmd+K keydown event on window when triggering CommandPalette shortcut', () => {
      const dispatched: KeyboardEvent[] = [];
      const mockWindow = {
        dispatchEvent: (evt: Event) => {
          dispatched.push(evt as KeyboardEvent);
          return true;
        },
      };
      vi.stubGlobal('window', mockWindow);
      vi.stubGlobal(
        'KeyboardEvent',
        class MockKeyboardEvent {
          key: string;
          metaKey: boolean;
          bubbles: boolean;
          constructor(_type: string, init: { key: string; metaKey: boolean; bubbles: boolean }) {
            this.key = init.key;
            this.metaKey = init.metaKey;
            this.bubbles = init.bubbles;
          }
        }
      );

      try {
        triggerCommandPaletteShortcut();
        expect(dispatched).toHaveLength(1);
        expect(dispatched[0].key).toBe('k');
        expect(dispatched[0].metaKey).toBe(true);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('enforces accessible mobile drawer focus trap, Escape close, scrim, and IntersectionObserver polarity', () => {
      const navbarPath = path.resolve(
        __dirname,
        '../../src/components/editorial/AtelierNavbar.tsx'
      );
      const source = fs.readFileSync(navbarPath, 'utf8');

      expect(source).toContain('IntersectionObserver');
      expect(source).toContain('id="atelier-mobile-drawer"');
      expect(source).toContain('aria-modal="true"');
      expect(source).toContain('bg-surface-scrim');
      expect(source).toContain('z-[var(--z-drawer)]');
      expect(source).toContain("e.key === \"Escape\"");
      expect(source).toContain("e.key === \"Tab\"");
      expect(source).toContain('e.shiftKey');
      expect(source).toContain('previousFocusRef');
      expect(source).toContain('light:bg-surface-glass-light');
      expect(source).toContain('motion-reduce:transition-none');
      expect(source).not.toContain('rounded-full');
    });
  });

  describe('MonographHero & Quick Configurator', () => {
    it('renders accessible hero heading, priority local plate photo, trust markers, sentinel, and configurator link', () => {
      const html = renderToStaticMarkup(
        <PreferencesProvider>
          <MonographHero />
        </PreferencesProvider>
      );

      expect(html).toContain('id="atelier-hero"');
      expect(html).toContain('aria-labelledby="monograph-hero-heading"');
      expect(html).toContain('<h1 id="monograph-hero-heading"');
      expect(html).toContain('src="/luxury_album_dark.png"');
      expect(html).toContain('data-priority="true"');
      expect(html).toContain('Request Private Quote');
      expect(html).toContain('View Editions');
      expect(html).toContain('id="hero-sentinel"');

      for (const marker of HERO_TRUST_MARKERS) {
        expect(html).toContain(marker.title);
      }

      // Quick Configurator initial URL & tabular-nums estimate
      expect(html).toContain('/pricing?size=12x36&amp;sheets=30');
      expect(html).toContain('tabular-nums');
      expect(html).not.toContain('rounded-full');
    });

    it('builds valid /pricing query parameters and computes indicative estimates deterministically', () => {
      expect(buildPricingConfiguratorHref({ size: '14x40', sheets: 40 })).toBe(
        '/pricing?size=14x40&sheets=40'
      );
      expect(buildPricingConfiguratorHref({ size: '10x10', sheets: 5 })).toBe(
        '/pricing?size=10x10&sheets=10'
      );

      const expectedPanoramic = HERO_ALBUM_SIZES.find((s) => s.id === '12x36')!.indicativeRateInr * 40;
      expect(estimateQuickConfigureTotal('12x36', 40)).toBe(expectedPanoramic);
    });
  });
});

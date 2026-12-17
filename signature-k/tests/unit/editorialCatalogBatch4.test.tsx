import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import * as fs from 'fs';
import * as path from 'path';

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

vi.mock('@/components/Flipbook', () => ({
  default: ({ images }: { images: string[] }) => (
    <div data-testid="mock-flipbook" data-image-count={images.length} />
  ),
}));

import { PreferencesProvider } from '@/components/PreferencesProvider';
import { SelectedCommissionsMasonry } from '@/components/editorial/SelectedCommissionsMasonry';
import { EditionCarousel, stepCarouselIndex } from '@/components/editorial/EditionCarousel';
import { CommissionTierMatrix } from '@/components/editorial/CommissionTierMatrix';
import {
  buildPricingHrefFromSpec,
  DEFAULT_COMMISSION_TIERS,
  DEFAULT_EDITIONS_CATALOG,
  DEFAULT_SELECTED_COMMISSIONS,
  resolveEditionStartingPrice,
  resolveTierPackagePrice,
} from '@/components/editorial/catalogData';
import { ATELIER_NAV_LEFT, ATELIER_NAV_RIGHT } from '@/components/editorial/heroConfig';
import type { PricingRow } from '@/lib/api/pricing';

const MOCK_PRICING_ROWS: PricingRow[] = [
  {
    id: 'p-basic',
    tier: 'basic',
    collection: 'classic',
    finish: 'matte',
    size: '12x18',
    rate: 310,
    is_active: true,
  },
  {
    id: 'p-standard',
    tier: 'standard',
    collection: 'classic',
    finish: 'velvet_matte',
    size: '12x36',
    rate: 440,
    is_active: true,
  },
  {
    id: 'p-premium',
    tier: 'premium',
    collection: 'luxe',
    finish: 'italian_leather',
    size: '14x40',
    rate: 660,
    is_active: true,
  },
];

describe('Editorial Catalog Batch 4 (Commissions Masonry, Edition Carousel, Tier Matrix)', () => {
  describe('SelectedCommissionsMasonry & Flipbook Modal Focus Restoration', () => {
    it('renders masonry captions, selective arch photography masks, circular monograph stamp, and ↗ Flipbook triggers', () => {
      const html = renderToStaticMarkup(
        <PreferencesProvider>
          <SelectedCommissionsMasonry />
        </PreferencesProvider>
      );

      expect(html).toContain('id="portfolio"');
      expect(html).toContain('— SELECTED COMMISSIONS —');
      expect(html).toContain('data-testid="monograph-circular-stamp"');
      expect(html).toContain('rounded-t-[999px]');
      expect(html).toContain('tabular-nums');

      for (const commission of DEFAULT_SELECTED_COMMISSIONS) {
        const escapedTitle = commission.coupleOrProject.replace(/&/g, '&amp;');
        expect(html).toContain(escapedTitle);
        expect(html).toContain(commission.year);
        expect(html).toContain(`Inspect ${escapedTitle} monograph in Flipbook`);
      }
    });

    it('wires real Flipbook.tsx inside Modal.tsx with trigger focus tracking & returnFocusRef restoration', () => {
      const masonrySource = fs.readFileSync(
        path.resolve(__dirname, '../../src/components/editorial/SelectedCommissionsMasonry.tsx'),
        'utf8'
      );
      const modalSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/components/Modal.tsx'),
        'utf8'
      );

      expect(masonrySource).toContain('import Flipbook from "@/components/Flipbook"');
      expect(masonrySource).toContain('<Modal');
      expect(masonrySource).toContain('returnFocusRef={activeTriggerRef}');
      expect(masonrySource).toContain('e.currentTarget');
      expect(masonrySource).toContain('trigger.focus()');
      expect(modalSource).toContain('explicitReturnTarget ?? previousFocusRef.current');
      expect(modalSource).toContain("e.key === 'Escape'");
    });
  });

  describe('EditionCarousel Keyboard Navigation & Prev/Next Disabled Bounds', () => {
    it('clamps carousel index safely at start and end bounds', () => {
      const total = DEFAULT_EDITIONS_CATALOG.length;
      expect(stepCarouselIndex(0, 'prev', total)).toBe(0);
      expect(stepCarouselIndex(0, 'next', total)).toBe(1);
      expect(stepCarouselIndex(total - 1, 'next', total)).toBe(total - 1);
      expect(stepCarouselIndex(total - 1, 'prev', total)).toBe(total - 2);
      expect(stepCarouselIndex(0, 'next', 0)).toBe(0);
    });

    it('renders dark obsidian carousel with disabled Previous control at start, zero pills, currency formatting, and keyboard handler', () => {
      const html = renderToStaticMarkup(
        <PreferencesProvider>
          <EditionCarousel pricingRows={MOCK_PRICING_ROWS} />
        </PreferencesProvider>
      );

      expect(html).toContain('id="editions"');
      expect(html).toContain('bg-[#09090B]');
      expect(html).toContain('aria-roledescription="carousel"');
      expect(html).toContain('aria-label="Previous edition"');
      expect(html).toContain('aria-label="Next edition"');
      expect(html).toContain('disabled=""');
      expect(html).toContain('01 / 05');
      expect(html).toContain('Linen Classic');
      expect(html).toContain('Collector Clamshell');
      expect(html).toContain('Inspect Specs');
      expect(html).not.toContain('rounded-full');

      // Live pricing row override applied to Silk Velvet (440 * 30 = 13,200 INR)
      const silkEdition = DEFAULT_EDITIONS_CATALOG.find((e) => e.id === 'silk-velvet')!;
      expect(resolveEditionStartingPrice(silkEdition, MOCK_PRICING_ROWS)).toBe(13200);
      expect(html).toContain('13,200');

      const carouselSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/components/editorial/EditionCarousel.tsx'),
        'utf8'
      );
      expect(carouselSource).toContain("e.key === \"ArrowRight\"");
      expect(carouselSource).toContain("e.key === \"ArrowLeft\"");
      expect(carouselSource).toContain('returnFocusRef={activeInspectTriggerRef}');
    });
  });

  describe('CommissionTierMatrix Pricing Configurator Query-Param Wiring', () => {
    it('builds exact /pricing query parameters for each commission tier package', () => {
      for (const tierPkg of DEFAULT_COMMISSION_TIERS) {
        const href = buildPricingHrefFromSpec({
          tier: tierPkg.tier,
          collection: tierPkg.collection,
          finish: tierPkg.finish,
          size: tierPkg.size,
          sheets: tierPkg.sheets,
        });
        expect(href).toContain('/pricing?');
        expect(href).toContain(`tier=${tierPkg.tier}`);
        expect(href).toContain(`collection=${tierPkg.collection}`);
        expect(href).toContain(`finish=${tierPkg.finish}`);
        expect(href).toContain(`size=${tierPkg.size}`);
        expect(href).toContain(`sheets=${tierPkg.sheets}`);
      }
    });

    it('renders 3-column tier matrix with Most Commissioned highlight, tabular-nums specs, and Pricing Configurator CTAs', () => {
      const html = renderToStaticMarkup(
        <PreferencesProvider>
          <CommissionTierMatrix pricingRows={MOCK_PRICING_ROWS} />
        </PreferencesProvider>
      );

      expect(html).toContain('id="packages"');
      expect(html).toContain('Essential');
      expect(html).toContain('Atelier Signature');
      expect(html).toContain('Heirloom Box Set');
      expect(html).toContain('Most Commissioned');
      expect(html).toContain('border-t-2 border-t-accent-signature');
      expect(html).toContain('tabular-nums');
      expect(html).not.toContain('rounded-full');

      // Live PricingRow matrix pricing verified (premium 660 * 50 = 33,000 INR)
      const premiumPkg = DEFAULT_COMMISSION_TIERS[2];
      expect(resolveTierPackagePrice(premiumPkg, MOCK_PRICING_ROWS)).toBe(33000);
      expect(html).toContain('33,000');

      // Query param pre-fill links in rendered HTML
      expect(html).toContain(
        '/pricing?tier=standard&amp;collection=classic&amp;finish=velvet_matte&amp;size=12x36&amp;sheets=35'
      );
      expect(html).toContain(
        '/pricing?tier=premium&amp;collection=luxe&amp;finish=italian_leather&amp;size=14x40&amp;sheets=50'
      );
    });

    it('matches landing anchor IDs (#portfolio, #editions, #packages) with AtelierNavbar links', () => {
      const homeSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/(main)/page.tsx'),
        'utf8'
      );
      expect(homeSource).toContain('SelectedCommissionsMasonry id="portfolio"');
      expect(homeSource).toContain('EditionCarousel id="editions"');
      expect(homeSource).toContain('CommissionTierMatrix id="packages"');

      const allNavHrefs = [...ATELIER_NAV_LEFT, ...ATELIER_NAV_RIGHT].map((i) => i.href);
      expect(allNavHrefs).toContain('/#portfolio');
      expect(allNavHrefs).toContain('/#editions');
      expect(allNavHrefs).toContain('/#packages');
    });
  });
});

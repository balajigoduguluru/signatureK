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

import { CurvedPortraitRibbon } from '@/components/editorial/CurvedPortraitRibbon';
import { AtelierStorySplit } from '@/components/editorial/AtelierStorySplit';
import { DialMetricsArc } from '@/components/editorial/DialMetricsArc';
import { AtelierBentoGrid } from '@/components/editorial/AtelierBentoGrid';
import {
  DEFAULT_DIAL_KPIS,
  DEFAULT_RIBBON_PLATES,
} from '@/components/editorial/editorialData';
import { ATELIER_NAV_LEFT } from '@/components/editorial/heroConfig';

describe('Paper Mirror Editorial Sections (Batch 3)', () => {
  it('CurvedPortraitRibbon renders perspective plates, 3 craft rules, local assets, and reduced-motion planar fallbacks', () => {
    const html = renderToStaticMarkup(<CurvedPortraitRibbon />);

    expect(html).toContain('id="portfolio"');
    expect(html).toContain('overflow-x-clip');
    expect(html).toContain('snap-x snap-mandatory');
    expect(html).toContain('Museum Print Color');
    expect(html).toContain('Lay-Flat Binding');
    expect(html).toContain('White-Glove Studio OS');
    expect(html).toContain('motion-reduce:transform-none!');
    expect(html).toContain('tabular-nums');
    expect(html).not.toContain('rounded-full');

    for (const plate of DEFAULT_RIBBON_PLATES) {
      expect(html).toContain(`src="${plate.src}"`);
      const assetPath = path.resolve(__dirname, '../../public', plate.src.replace(/^\//, ''));
      expect(fs.existsSync(assetPath)).toBe(true);
    }
  });

  it('AtelierStorySplit renders offset mat backdrop, ruled micro-eyebrow, and Read Monograph Philosophy toggle', () => {
    const html = renderToStaticMarkup(<AtelierStorySplit />);

    expect(html).toContain('id="atelier"');
    expect(html).toContain('— THE ATELIER —');
    expect(html).toContain('data-testid="atelier-offset-plate"');
    expect(html).toContain('bg-surface-mat-offset');
    expect(html).toContain('Read Monograph Philosophy');
    expect(html).toContain('aria-controls="atelier-philosophy-note"');
    expect(html).toContain('motion-reduce:transform-none');
    expect(html).not.toContain('rounded-full');
  });

  it('DialMetricsArc renders SVG tick-mark ruler, configurable KPI props, and reduced-motion fallback', () => {
    const defaultHtml = renderToStaticMarkup(<DialMetricsArc />);
    expect(defaultHtml).toContain('id="process"');
    expect(defaultHtml).toContain('<svg');
    expect(defaultHtml).toContain('var(--accent-signature)');
    expect(defaultHtml).toContain('Explore Process');
    expect(defaultHtml).toContain('motion-reduce:transform-none!');
    expect(defaultHtml).not.toContain('rounded-full');

    for (const metric of DEFAULT_DIAL_KPIS) {
      expect(defaultHtml).toContain(metric.value);
      expect(defaultHtml).toContain(metric.label);
    }

    const customKpis = [
      { value: '22+', label: 'Master Binders', detail: 'Jaipur & Mumbai' },
      { value: '1,240', label: 'Volumes Bound', detail: 'Custom Linens' },
      { value: '100%', label: 'Archival Cotton', detail: 'Acid-Free Tested' },
      { value: '48h', label: 'Proof Turnaround', detail: 'Dedicated Proofing' },
    ];
    const customHtml = renderToStaticMarkup(
      <DialMetricsArc id="custom-process" kpis={customKpis} />
    );

    expect(customHtml).toContain('id="custom-process"');
    for (const metric of customKpis) {
      expect(customHtml).toContain(metric.value);
      expect(customHtml).toContain(metric.label);
    }
    expect(customHtml).not.toContain('680+');
  });

  it('AtelierBentoGrid renders 2x2 asymmetric bento tiles with taupe and sage mat plates and unclipped focus rings', () => {
    const html = renderToStaticMarkup(<AtelierBentoGrid />);

    expect(html).toContain('id="studio-os"');
    expect(html).toContain('Bespoke Spread Curation');
    expect(html).toContain('Live Proofing OS');
    expect(html).toContain('Transparent Timeline &amp; SLA');
    expect(html).toContain('Dedicated Print Concierge');
    expect(html).toContain('bg-surface-gallery');
    expect(html).toContain('bg-surface-mat-taupe text-ink-on-mat-taupe');
    expect(html).toContain('bg-surface-mat-sage text-ink-on-mat-sage');
    expect(html).toContain('focus-visible:outline-offset-2');
    expect(html).toContain('motion-reduce:transform-none');
    expect(html).not.toContain('rounded-full');
  });

  it('mounts Paper Mirror section anchors matching AtelierNavbar links on home page', () => {
    const homeSource = fs.readFileSync(
      path.resolve(__dirname, '../../src/app/(main)/page.tsx'),
      'utf8'
    );

    expect(homeSource).toContain('CurvedPortraitRibbon id="archive"');
    expect(homeSource).toContain('AtelierStorySplit id="atelier"');
    expect(homeSource).toContain('DialMetricsArc id="process"');
    expect(homeSource).toContain('AtelierBentoGrid id="studio-os"');
    expect(homeSource).toContain('SelectedCommissionsMasonry id="portfolio"');

    const navHrefs = ATELIER_NAV_LEFT.map((item) => item.href);
    expect(navHrefs).toContain('/#portfolio');
    expect(navHrefs).toContain('/#process');
  });
});

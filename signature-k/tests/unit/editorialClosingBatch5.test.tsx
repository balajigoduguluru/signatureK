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

import { FlipbookProofBand } from '@/components/editorial/FlipbookProofBand';
import { ClientReviewStrip, stepReviewPage } from '@/components/editorial/ClientReviewStrip';
import { AtelierFaqSplit } from '@/components/editorial/AtelierFaqSplit';
import { MonographFooter } from '@/components/editorial/MonographFooter';
import {
  CLIENT_VIGNETTES,
  DEFAULT_ATELIER_FAQS,
  DEFAULT_CLIENT_REVIEWS,
  validatePrivateViewingEmail,
} from '@/components/editorial/closingData';

describe('Editorial Closing Batch 5 (Flipbook Proof, Reviews, FAQ, Monograph Footer & Guardrails)', () => {
  describe('FlipbookProofBand', () => {
    it('renders dark Warm Obsidian tablet frame with flanking vignette plates and zero pills', () => {
      const html = renderToStaticMarkup(<FlipbookProofBand />);

      expect(html).toContain('id="proofing-experience"');
      expect(html).toContain('bg-[#09090B]');
      expect(html).toContain('— STUDIO OS PROOFING —');
      expect(html).toContain('Studio OS · Proof Viewer');
      expect(html).toContain('Interactive Preview');
      expect(html).not.toContain('rounded-full');

      for (const vignette of CLIENT_VIGNETTES) {
        expect(html).toContain(vignette.code);
        expect(html).toContain(vignette.src);
      }
    });
  });

  describe('ClientReviewStrip', () => {
    it('clamps pagination safely across prev/next bounds', () => {
      expect(stepReviewPage(0, 'prev', 2)).toBe(0);
      expect(stepReviewPage(0, 'next', 2)).toBe(1);
      expect(stepReviewPage(1, 'next', 2)).toBe(1);
      expect(stepReviewPage(1, 'prev', 2)).toBe(0);
      expect(stepReviewPage(0, 'next', 1)).toBe(0);
    });

    it('renders 4-column translucent dark glass cards, tabular-nums ratings, disabled Previous control, and zero-pill avatars', () => {
      const html = renderToStaticMarkup(<ClientReviewStrip />);

      expect(html).toContain('id="reviews"');
      expect(html).toContain('bg-surface-glass-dark');
      expect(html).toContain('border-border-glass-dark');
      expect(html).toContain('aria-label="Previous client reviews"');
      expect(html).toContain('aria-label="Next client reviews"');
      expect(html).toContain('disabled=""');
      expect(html).toContain('01 / 02');
      expect(html).toContain('role="progressbar"');
      expect(html).toContain('8 Verified Commissions');
      expect(html).toContain('tabular-nums');
      expect(html).not.toContain('rounded-full');

      for (const review of DEFAULT_CLIENT_REVIEWS.slice(0, 4)) {
        const escapedName = review.clientName.replace(/&/g, '&amp;');
        expect(html).toContain(escapedName);
        expect(html).toContain(review.rating);
        expect(html).toContain(review.initials);
      }
    });
  });

  describe('AtelierFaqSplit', () => {
    it('renders Paper Mirror split accordion with accessible ARIA attributes and hairline rules', () => {
      const html = renderToStaticMarkup(<AtelierFaqSplit />);

      expect(html).toContain('id="faq"');
      expect(html).toContain('light bg-surface-canvas');
      expect(html).toContain('— FREQUENTLY ASKED —');
      expect(html).toContain('aria-expanded="true"');
      expect(html).toContain('aria-expanded="false"');
      expect(html).toContain('role="region"');
      expect(html).toContain('PLATE 09 · MATERIAL ARCHIVE');
      expect(html).toContain('tabular-nums');
      expect(html).not.toContain('rounded-full');

      const firstFaq = DEFAULT_ATELIER_FAQS[0];
      expect(html).toContain(`aria-controls="faq-panel-${firstFaq.id}"`);
      expect(html).toContain(`id="faq-trigger-${firstFaq.id}"`);
      expect(html).toContain(firstFaq.question);
      expect(html).toContain(firstFaq.answer);
    });

    it('implements ArrowDown, ArrowUp, Home, End, and Escape keyboard navigation with motion-reduce fallback', () => {
      const faqSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/components/editorial/AtelierFaqSplit.tsx'),
        'utf8'
      );

      expect(faqSource).toContain('e.key === "ArrowDown"');
      expect(faqSource).toContain('e.key === "ArrowUp"');
      expect(faqSource).toContain('e.key === "Home"');
      expect(faqSource).toContain('e.key === "End"');
      expect(faqSource).toContain('e.key === "Escape"');
      expect(faqSource).toContain('motion-reduce:transition-none');
    });
  });

  describe('MonographFooter & Private Viewing Validation', () => {
    it('validates Private Viewing Invite email addresses cleanly', () => {
      expect(validatePrivateViewingEmail('')).toMatch(/Please enter an email address/i);
      expect(validatePrivateViewingEmail('   ')).toMatch(/Please enter an email address/i);
      expect(validatePrivateViewingEmail('invalid-email')).toMatch(/valid email address/i);
      expect(validatePrivateViewingEmail('curator@atelier.in')).toBeNull();
    });

    it('renders oversized muted [ S | K ] watermark, ⌘K trigger, Private Viewing form, and dynamic copyright year', () => {
      const html = renderToStaticMarkup(<MonographFooter copyrightYear={2027} />);

      expect(html).toContain('bg-[#09090B]');
      expect(html).toContain('aria-label="Open Command Palette (⌘K)"');
      expect(html).toContain('Studio Index');
      expect(html).toContain('⌘K');
      expect(html).toContain('Private Viewing Invite');
      expect(html).toContain('Request Invite');
      expect(html).toContain('2027 Signature K Atelier');
      expect(html).toContain('[ S ');
      expect(html).not.toContain('rounded-full');

      const footerSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/components/editorial/MonographFooter.tsx'),
        'utf8'
      );
      expect(footerSource).toContain('await submitEnquiry(');
      expect(footerSource).toContain('role="alert"');
    });

    it('mounts all closing bands on landing page without duplicating footer in layout', () => {
      const homeSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/(main)/page.tsx'),
        'utf8'
      );
      const layoutSource = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/(main)/layout.tsx'),
        'utf8'
      );

      expect(homeSource).toContain('<FlipbookProofBand id="proofing-experience" />');
      expect(homeSource).toContain('<ClientReviewStrip id="reviews" />');
      expect(homeSource).toContain('<AtelierFaqSplit id="faq" />');
      expect(layoutSource).toContain('<MonographFooter />');
      expect(layoutSource).not.toContain('<Footer');
    });
  });

  describe('Zero-Pill & Utilitarian Guardrails Across Editorial + Admin + Portal', () => {
    it('enforces zero rounded-full pills across all editorial components except the single circular scroll-stamp', () => {
      const editorialDir = path.resolve(__dirname, '../../src/components/editorial');
      const files = fs
        .readdirSync(editorialDir)
        .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));

      for (const file of files) {
        const content = fs.readFileSync(path.join(editorialDir, file), 'utf8');
        const matches = [...content.matchAll(/rounded-full/g)];

        if (file === 'SelectedCommissionsMasonry.tsx') {
          expect(matches.length).toBe(1);
          expect(content).toContain('data-testid="monograph-circular-stamp"');
        } else {
          expect(matches.length, `Unexpected rounded-full in ${file}`).toBe(0);
        }

        if (file !== 'SelectedCommissionsMasonry.tsx') {
          expect(content, `Unexpected arch photo mask in ${file}`).not.toContain('rounded-t-[999px]');
        }
      }
    });

    it('verifies /admin and /portal apply restrained [ S | K ] header & tabular-nums KPI alignment with zero marketing motifs', () => {
      const adminLayout = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/admin/layout.tsx'),
        'utf8'
      );
      const adminDashboard = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/admin/page.tsx'),
        'utf8'
      );
      const adminOrders = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/admin/orders/page.tsx'),
        'utf8'
      );
      const portalShared = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/portal/shared.tsx'),
        'utf8'
      );
      const portalDashboard = fs.readFileSync(
        path.resolve(__dirname, '../../src/app/portal/dashboard/page.tsx'),
        'utf8'
      );

      for (const [name, src] of [
        ['admin/layout.tsx', adminLayout],
        ['admin/page.tsx', adminDashboard],
        ['admin/orders/page.tsx', adminOrders],
        ['portal/shared.tsx', portalShared],
        ['portal/dashboard/page.tsx', portalDashboard],
      ] as const) {
        expect(src, `${name} must remain pill-free`).not.toContain('rounded-full');
        expect(src, `${name} must not mount CurvedPortraitRibbon`).not.toContain(
          'CurvedPortraitRibbon'
        );
        expect(src, `${name} must not mount arch masks`).not.toContain('rounded-t-[999px]');
      }

      // Bracketed [ S | K ] + translucent sticky glass headers
      expect(adminLayout).toContain('bg-surface-glass-dark light:bg-surface-glass-light');
      expect(adminLayout).toContain('Studio OS Atelier');
      expect(portalShared).toContain('bg-surface-glass-dark light:bg-surface-glass-light');
      expect(adminOrders).toContain('bg-surface-glass-dark light:bg-surface-glass-light');

      // Crisp hairline tabular-nums KPI ledgers
      expect(adminDashboard).toContain('divide-hairline');
      expect(adminDashboard).toContain('tabular-nums');
      expect(portalDashboard).toContain('divide-hairline');
      expect(portalDashboard).toContain('tabular-nums');
    });
  });
});

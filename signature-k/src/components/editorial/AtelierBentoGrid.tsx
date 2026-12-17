import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock3, Layers, Sparkles } from "lucide-react";

export interface BentoTimelineStep {
  code: string;
  stage: string;
  sla: string;
}

export interface AtelierBentoGridProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  curationImageSrc?: string;
  conciergeImageSrc?: string;
  timelineSteps?: readonly BentoTimelineStep[];
}

const DEFAULT_TIMELINE_STEPS: readonly BentoTimelineStep[] = [
  { code: "01", stage: "Private Spread Proofing", sla: "48 Hours" },
  { code: "02", stage: "12-Channel Pigment Run", sla: "05 Days" },
  { code: "03", stage: "Hand Casing & Foil Press", sla: "04 Days" },
  { code: "04", stage: "Insured Atelier Dispatch", sla: "02 Days" },
];

export function AtelierBentoGrid({
  id = "studio-os",
  eyebrow = "ATELIER INFRASTRUCTURE",
  heading = "Craft stewardship meets digital precision.",
  subheading = "Designed as a calm operating room for studios and couples—combining hands-on printmaking with transparent milestone accountability.",
  curationImageSrc = "/cinematic_bg.png",
  conciergeImageSrc = "/hero_bg_3.jpg",
  timelineSteps = DEFAULT_TIMELINE_STEPS,
}: AtelierBentoGridProps) {
  return (
    <section
      id={id}
      aria-labelledby="atelier-bento-heading"
      className="light bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10 sm:mb-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
            </div>
            <h2
              id="atelier-bento-heading"
              className="font-serif font-normal text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 [text-wrap:balance]"
            >
              {heading}
            </h2>
          </div>

          <p className="font-sans text-sm sm:text-base text-ink-secondary max-w-md leading-relaxed">
            {subheading}
          </p>
        </div>

        {/* Asymmetric 12-Column 2x2 Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* ROW 1, TILE 1 (7 cols): Full-Bleed Photo Plate — Bespoke Spread Curation */}
          <Link
            href="/portfolio"
            className="lg:col-span-7 group relative block rounded-[4px] border border-hairline-strong bg-[#09090B] min-h-[340px] sm:min-h-[390px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            {/* Inner overflow-hidden image frame preserves unclipped outer focus-visible ring */}
            <div className="relative h-full min-h-[340px] sm:min-h-[390px] w-full overflow-hidden rounded-[3px]">
              <Image
                src={curationImageSrc}
                alt="Curated double-page heirloom wedding spread laid open inside the Signature K atelier"
                fill
                sizes="(min-width: 1024px) 58vw, 94vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
              />
              {/* Accessible Dark Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/50 to-[#09090B]/20 pointer-events-none"
              />

              <div className="relative z-10 h-full min-h-[340px] sm:min-h-[390px] p-6 sm:p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark font-mono text-[10px] uppercase tracking-[0.18em] text-[#E5C384]">
                    <Layers className="w-3 h-3" aria-hidden="true" />
                    <span>EDITION 01 · CURATION</span>
                  </span>
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark text-[#FAF9F6] group-hover:border-[#C9A86A] transition-colors motion-reduce:transition-none">
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="max-w-lg">
                  <h3 className="font-serif font-normal text-2xl sm:text-3xl leading-[1.12] text-[#FAF9F6] pb-0.5 mb-2.5">
                    Bespoke Spread Curation
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-[#D4D0C7] leading-relaxed">
                    Architectural pacing across every double-page folio—balancing full-bleed portraits, breathing margins, and bespoke typography before press setup begins.
                  </p>
                </div>
              </div>
            </div>
          </Link>

          {/* ROW 1, TILE 2 (5 cols): Gallery Bone (#F1EEE6) — Live Proofing OS */}
          <div className="lg:col-span-5 rounded-[4px] border border-hairline-strong bg-surface-gallery text-ink-primary p-6 sm:p-8 flex flex-col justify-between min-h-[340px] sm:min-h-[390px]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-signature-text">
                  STUDIO OS · PROOFING ROOM
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] bg-status-success-bg text-status-success-fg border border-status-success-border font-sans text-[11px] font-medium tabular-nums">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  <span>Proof Signed</span>
                </span>
              </div>

              <h3 className="font-serif font-normal text-2xl sm:text-[1.75rem] leading-[1.12] text-ink-primary pb-0.5 mb-2.5">
                Live Proofing OS
              </h3>
              <p className="font-sans text-sm text-ink-secondary leading-relaxed mb-6">
                Review spreads sequentially inside our private flipbook, pin retouching remarks at exact coordinates, and authorize press locks with one click.
              </p>

              {/* Minimal Tactile Proofing Folio Preview */}
              <div className="rounded-[4px] border border-hairline-strong bg-surface-elevated p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted tabular-nums">
                  <span>FOLIO SK-2026-0891</span>
                  <span className="text-ink-primary">Spread 04 / 30</span>
                </div>
                <div className="h-1.5 w-full bg-surface-gallery rounded-[2px] overflow-hidden">
                  <div className="h-full w-4/5 bg-accent-signature" />
                </div>
                <div className="flex items-center justify-between text-[11px] font-sans text-ink-secondary tabular-nums">
                  <span>Color Profile: Adobe RGB Rag</span>
                  <span className="font-mono text-accent-signature-text">ΔE &lt; 0.8</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-hairline flex items-center justify-between gap-3">
              <Link
                href="/portal/orders"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-[2px] bg-surface-elevated hover:bg-surface-canvas text-ink-primary border border-hairline-strong hover:border-accent-signature font-sans text-xs uppercase tracking-[0.14em] font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Open Proofing Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* ROW 2, TILE 3 (5 cols): Solid --surface-mat-taupe — Transparent Timeline & SLA */}
          <div className="lg:col-span-5 rounded-[4px] border border-hairline-strong bg-surface-mat-taupe text-ink-on-mat-taupe p-6 sm:p-8 flex flex-col justify-between min-h-[340px] sm:min-h-[390px]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-on-mat-taupe tabular-nums">
                  SCHEDULE GUARANTEE · 13 DAYS
                </span>
                <Clock3 className="w-4 h-4 text-ink-on-mat-taupe" aria-hidden="true" />
              </div>

              <h3 className="font-serif font-normal text-2xl sm:text-[1.75rem] leading-[1.12] text-ink-on-mat-taupe pb-0.5 mb-2.5">
                Transparent Timeline &amp; SLA
              </h3>
              <p className="font-sans text-sm text-ink-on-mat-taupe/85 leading-relaxed mb-5">
                Predictable handcraft windows published upfront—never opaque studio queues or unannounced courier delays.
              </p>

              {/* Deterministic SLA Breakdown */}
              <div className="divide-y divide-[rgba(18,18,20,0.16)] border-y border-[rgba(18,18,20,0.16)]">
                {timelineSteps.map((step) => (
                  <div
                    key={step.code}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[10px] opacity-75">{step.code}</span>
                      <span className="font-sans font-medium truncate">{step.stage}</span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold shrink-0">
                      {step.sla}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 mt-6">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-[2px] bg-[#121214] hover:bg-[#242428] text-[#FAF9F6] border border-[#121214] font-sans text-xs uppercase tracking-[0.14em] font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#121214]"
              >
                <span>Estimate Your Commission</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* ROW 2, TILE 4 (7 cols): Deep Botanical Sage (--surface-mat-sage) — Dedicated Print Concierge */}
          <div className="lg:col-span-7 group rounded-[4px] border border-hairline-strong bg-surface-mat-sage text-ink-on-mat-sage p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch min-h-[340px] sm:min-h-[390px]">
            <div className="md:col-span-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[2px] border border-[rgba(250,249,246,0.22)] font-mono text-[10px] uppercase tracking-[0.18em] text-[#E5C384] mb-5">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>ATELIER CONCIERGE · 1:1 ADVISORY</span>
                </div>

                <h3 className="font-serif font-normal text-2xl sm:text-3xl leading-[1.12] text-ink-on-mat-sage pb-0.5 mb-3">
                  Dedicated Print Concierge
                </h3>
                <p className="font-sans text-sm sm:text-base text-ink-on-mat-sage/90 leading-relaxed">
                  Work alongside a dedicated production advisor for linen swatch pairing, custom monogram brass dies, and multi-volume parent replica suites shipped worldwide.
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-[rgba(250,249,246,0.16)] flex flex-wrap items-center gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#FAF9F6] hover:bg-[#EAE5D9] text-[#121214] border border-[#FAF9F6] font-sans text-xs uppercase tracking-[0.14em] font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#FAF9F6]"
                >
                  <span>Speak With an Advisor</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Framed Portrait Plate Inside Overflow-Hidden Frame */}
            <div className="md:col-span-5 relative min-h-[220px] rounded-[3px] overflow-hidden border border-[rgba(250,249,246,0.20)] bg-[#2B332A]">
              <Image
                src={conciergeImageSrc}
                alt="Portrait editorial photograph prepared for linen casing inside the atelier"
                fill
                sizes="(min-width: 1024px) 24vw, 90vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

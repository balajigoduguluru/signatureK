"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";

export interface AtelierStorySplitProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  leadParagraph?: string;
  bodyParagraph?: string;
  philosophyNote?: string;
  imageSrc?: string;
  imageAlt?: string;
  plateCaptionCode?: string;
  plateCaptionDetail?: string;
  processHref?: string;
}

export function AtelierStorySplit({
  id = "atelier",
  eyebrow = "— THE ATELIER —",
  heading = "An atelier where bookbinding remains a quiet ceremony.",
  leadParagraph = "Signature K exists for photographs that refuse to dissolve inside cloud folders. Inside our workshop, every monograph begins with raw museum cotton rag, pigment density proofs, and linen covers cut to the millimeter.",
  bodyParagraph = "Rather than rushing volumes off automated assembly lines, a single master binder stewards each commission from digital ink calibration through brass-die foil stamping and 48-hour press curing.",
  philosophyNote = "Our Monograph Philosophy rests on three permanent standards: zero optical brighteners that yellow paper over decades, acid-free Japanese kozo hinges rated past 100 years, and private human proofing prior to every press run.",
  imageSrc = "/hero_bg_1.jpg",
  imageAlt = "Artisan inspecting an archival fine-art monograph open on a linen studio workbench",
  plateCaptionCode = "PLATE 08 · BINDERY",
  plateCaptionDetail = "800 gsm acid-free cotton rag · 48h cured spine",
  processHref = "/services",
}: AtelierStorySplitProps) {
  const [philosophyOpen, setPhilosophyOpen] = useState(false);

  return (
    <section
      id={id}
      aria-labelledby="atelier-story-heading"
      className="light bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Tall Photographic Plate Over Offset Archival Backdrop */}
          <div className="lg:col-span-6">
            <div className="relative max-w-[520px] mx-auto lg:mx-0 pr-4 pb-4 sm:pr-7 sm:pb-7">
              {/* Archival Offset Backdrop Plate */}
              <div
                aria-hidden="true"
                data-testid="atelier-offset-plate"
                className="absolute inset-0 translate-x-4 translate-y-4 sm:translate-x-7 sm:translate-y-7 rounded-[4px] bg-surface-mat-offset border border-hairline pointer-events-none motion-reduce:transform-none"
              />

              {/* Foreground Tall Photographic Plate */}
              <figure className="relative rounded-[4px] border border-hairline-strong bg-surface-elevated shadow-plate group">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[3px] bg-surface-gallery">
                  <Image
                    src={imageSrc}
                    alt={imageAlt}
                    fill
                    sizes="(min-width: 1024px) 520px, 92vw"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </div>
                <figcaption className="px-4 py-3 border-t border-hairline bg-surface-elevated rounded-b-[3px] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-signature-text tabular-nums">
                    {plateCaptionCode}
                  </span>
                  <span className="font-sans text-xs text-ink-muted">
                    {plateCaptionDetail}
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Right Column: Ruled Micro-Eyebrow, Bodoni Headline & Philosophy Controls */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex items-center gap-3 mb-5">
              <span aria-hidden="true" className="w-8 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
            </div>

            <h2
              id="atelier-story-heading"
              className="font-serif font-normal text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 mb-6 [text-wrap:balance]"
            >
              {heading}
            </h2>

            <p className="font-sans text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl mb-5">
              {leadParagraph}
            </p>

            <p className="font-sans text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl mb-8">
              {bodyParagraph}
            </p>

            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                aria-expanded={philosophyOpen}
                aria-controls="atelier-philosophy-note"
                onClick={() => setPhilosophyOpen((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-3 rounded-[2px] bg-surface-elevated hover:bg-surface-gallery text-ink-primary border border-hairline-strong hover:border-accent-signature font-sans text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <BookOpen className="w-3.5 h-3.5 text-accent-signature-text" aria-hidden="true" />
                <span>Read Monograph Philosophy</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-200 motion-reduce:transition-none motion-reduce:transform-none ${
                    philosophyOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <Link
                href={processHref}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-[2px] bg-transparent text-accent-signature-text border border-accent-signature/60 hover:border-accent-signature hover:bg-accent-signature-subtle font-sans text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Atelier Craftsmanship</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Expandable Archival Philosophy Colophon */}
            {philosophyOpen && (
              <div
                id="atelier-philosophy-note"
                role="region"
                aria-label="Monograph Philosophy Colophon"
                className="mt-6 p-5 rounded-[4px] bg-surface-gallery border border-hairline-strong max-w-xl"
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-signature-text mb-2 tabular-nums">
                  ARCHIVAL COLOPHON · ISO 9706 PAPER GRADE
                </div>
                <p className="font-sans text-sm text-ink-primary leading-relaxed">
                  {philosophyNote}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

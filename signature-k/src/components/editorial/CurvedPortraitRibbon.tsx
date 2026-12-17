"use client";

import React from "react";
import Image from "next/image";
import {
  DEFAULT_CRAFT_RULES,
  DEFAULT_RIBBON_PLATES,
  type CraftRuleItem,
  type RibbonPlate,
} from "./editorialData";

export interface CurvedPortraitRibbonProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  plates?: readonly RibbonPlate[];
  craftRules?: readonly CraftRuleItem[];
}

// Progressive 3D arc transforms for desktop (>=768px), flattened automatically under prefers-reduced-motion.
const DESKTOP_ARC_SLOT_CLASSES: readonly string[] = [
  "md:[transform:perspective(1350px)_rotateY(20deg)_translateY(20px)_scale(0.89)]",
  "md:[transform:perspective(1350px)_rotateY(13deg)_translateY(9px)_scale(0.94)]",
  "md:[transform:perspective(1350px)_rotateY(6deg)_translateY(2px)_scale(0.98)]",
  "md:[transform:perspective(1350px)_rotateY(0deg)_translateY(0px)_scale(1)] z-10",
  "md:[transform:perspective(1350px)_rotateY(-6deg)_translateY(2px)_scale(0.98)]",
  "md:[transform:perspective(1350px)_rotateY(-13deg)_translateY(9px)_scale(0.94)]",
  "md:[transform:perspective(1350px)_rotateY(-20deg)_translateY(20px)_scale(0.89)]",
];

function getArcTransformClass(index: number, total: number): string {
  if (total === DESKTOP_ARC_SLOT_CLASSES.length) {
    return DESKTOP_ARC_SLOT_CLASSES[index] ?? "";
  }
  const mid = (total - 1) / 2;
  const dist = index - mid;
  if (Math.abs(dist) < 0.5) {
    return DESKTOP_ARC_SLOT_CLASSES[3];
  }
  if (dist <= -2.5) return DESKTOP_ARC_SLOT_CLASSES[0];
  if (dist <= -1.5) return DESKTOP_ARC_SLOT_CLASSES[1];
  if (dist < 0) return DESKTOP_ARC_SLOT_CLASSES[2];
  if (dist < 1.5) return DESKTOP_ARC_SLOT_CLASSES[4];
  if (dist < 2.5) return DESKTOP_ARC_SLOT_CLASSES[5];
  return DESKTOP_ARC_SLOT_CLASSES[6];
}

export function CurvedPortraitRibbon({
  id = "portfolio",
  eyebrow = "CURATED MONOGRAPH ARCHIVE",
  heading = "Bound to be held, not scrolled past.",
  subheading = "Every plate is individually color-graded for cotton rag and archival silk—never calibrated for backlit glass alone.",
  plates = DEFAULT_RIBBON_PLATES,
  craftRules = DEFAULT_CRAFT_RULES,
}: CurvedPortraitRibbonProps) {
  return (
    <section
      id={id}
      aria-labelledby="curved-ribbon-heading"
      className="light relative bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-20 lg:py-24 scroll-mt-24"
    >
      {/* Editorial Section Header */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mb-10 sm:mb-14">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
            </div>
            <h2
              id="curved-ribbon-heading"
              className="font-serif font-normal text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 [text-wrap:balance]"
            >
              {heading}
            </h2>
          </div>

          <p className="font-sans text-sm sm:text-base text-ink-secondary max-w-md leading-relaxed">
            {subheading}
          </p>
        </div>
      </div>

      {/* Mobile (<768px): Flat Horizontal Snap-Scrolling Strip */}
      <div
        className="md:hidden flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 pb-4"
        aria-label="Monograph plates gallery"
      >
        {plates.map((plate) => (
          <figure
            key={`mobile-${plate.id}`}
            className="shrink-0 w-[72vw] max-w-[280px] snap-center rounded-[4px] border border-hairline-strong bg-surface-elevated shadow-plate overflow-hidden"
          >
            <div className="relative aspect-[3/4] w-full bg-surface-gallery overflow-hidden">
              <Image
                src={plate.src}
                alt={plate.alt}
                fill
                sizes="280px"
                className="object-cover object-center"
              />
            </div>
            <figcaption className="px-3.5 py-3 border-t border-hairline flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-serif text-sm text-ink-primary truncate pb-0.5">
                  {plate.title}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted tabular-nums">
                  {plate.plateCode}
                </div>
              </div>
              <span className="font-mono text-[11px] text-ink-secondary tabular-nums shrink-0">
                {plate.format}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>

      {/* Desktop (>=768px): Pure-CSS Perspective Horizontal Arc */}
      <div
        data-testid="curved-ribbon-desktop"
        className="hidden md:block w-full overflow-x-clip py-4"
      >
        <div className="max-w-[1620px] mx-auto px-6 flex items-center justify-center gap-3.5 lg:gap-5">
          {plates.map((plate, index) => {
            const arcClass = getArcTransformClass(index, plates.length);
            return (
              <figure
                key={`desktop-${plate.id}`}
                className={`group shrink-0 w-[168px] lg:w-[205px] xl:w-[228px] rounded-[4px] border border-hairline-strong bg-surface-elevated shadow-plate transition-transform duration-700 ease-out motion-reduce:transform-none! motion-reduce:transition-none ${arcClass}`}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[3px] bg-surface-gallery">
                  <Image
                    src={plate.src}
                    alt={plate.alt}
                    fill
                    sizes="(min-width: 1280px) 228px, (min-width: 1024px) 205px, 168px"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </div>
                <figcaption className="px-3 py-2.5 border-t border-hairline bg-surface-elevated rounded-b-[3px] flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted tabular-nums">
                    {plate.plateCode}
                  </span>
                  <span className="font-mono text-[10px] text-ink-secondary tabular-nums truncate">
                    {plate.format}
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      {/* 3-Column Hairline-Separated Craft Rule Bar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-10 sm:mt-14">
        <div
          role="list"
          aria-label="Archival craft standards"
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline border-y border-hairline"
        >
          {craftRules.map((rule) => (
            <div
              key={rule.index}
              role="listitem"
              className="py-6 md:py-7 md:px-7 first:md:pl-0 last:md:pr-0 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-signature-text tabular-nums">
                  {rule.index}
                </span>
                <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg sm:text-xl text-ink-primary pb-0.5">
                {rule.title}
              </h3>
              <p className="font-sans text-sm text-ink-secondary leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

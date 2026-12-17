"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Layers } from "lucide-react";
import Flipbook from "@/components/Flipbook";
import { Modal } from "@/components/Modal";
import { usePreferences } from "@/components/PreferencesProvider";
import { getPricing, type PricingRow } from "@/lib/api/pricing";
import {
  buildPricingHrefFromSpec,
  DEFAULT_EDITIONS_CATALOG,
  resolveEditionStartingPrice,
  type EditionCatalogItem,
} from "./catalogData";

export interface EditionCarouselProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  editions?: readonly EditionCatalogItem[];
  pricingRows?: readonly PricingRow[];
}

export function stepCarouselIndex(
  current: number,
  direction: "prev" | "next",
  total: number
): number {
  if (total <= 0) return 0;
  const max = total - 1;
  if (direction === "prev") {
    return Math.max(0, current - 1);
  }
  return Math.min(max, current + 1);
}

export function EditionCarousel({
  id = "editions",
  eyebrow = "— ATELIER EDITIONS —",
  heading = "Five tactile architectures of permanence.",
  subheading = "Scroll across our signature bindings, or inspect individual spreads, cover substrates, and turnaround lead times.",
  editions = DEFAULT_EDITIONS_CATALOG,
  pricingRows,
}: EditionCarouselProps) {
  const { formatPrice, formatSize, currency } = usePreferences();
  const [liveRows, setLiveRows] = useState<PricingRow[]>(() =>
    pricingRows ? [...pricingRows] : []
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [inspectedEdition, setInspectedEdition] = useState<EditionCatalogItem | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const inspectRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeInspectTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (pricingRows) return;
    let cancelled = false;
    getPricing()
      .then((rows) => {
        if (!cancelled && rows.length > 0) {
          setLiveRows(rows);
        }
      })
      .catch(() => {
        // Retain curated catalog starting INR values if pricing endpoint is offline
      });
    return () => {
      cancelled = true;
    };
  }, [pricingRows]);

  const scrollToEditionIndex = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(editions.length - 1, nextIndex));
      setActiveIndex(clamped);
      const card = cardRefs.current[clamped];
      const track = trackRef.current;
      if (card && track && typeof track.scrollTo === "function") {
        const prefersReduced =
          typeof window !== "undefined" &&
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        track.scrollTo({
          left: Math.max(0, card.offsetLeft - 16),
          behavior: prefersReduced ? "auto" : "smooth",
        });
      }
    },
    [editions.length]
  );

  const handleStep = useCallback(
    (direction: "prev" | "next") => {
      const nextIdx = stepCarouselIndex(activeIndex, direction, editions.length);
      scrollToEditionIndex(nextIdx);
    },
    [activeIndex, editions.length, scrollToEditionIndex]
  );

  const handleRegionKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleStep("next");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleStep("prev");
    }
  };

  const handleOpenSpecs = (edition: EditionCatalogItem) => {
    activeInspectTriggerRef.current = inspectRefs.current[edition.id] ?? null;
    setInspectedEdition(edition);
  };

  const handleCloseSpecs = useCallback(() => {
    setInspectedEdition(null);
    const trigger = activeInspectTriggerRef.current;
    if (trigger && typeof document !== "undefined" && document.body.contains(trigger)) {
      window.requestAnimationFrame(() => {
        trigger.focus();
      });
    }
  }, []);

  const isAtStart = activeIndex <= 0;
  const isAtEnd = activeIndex >= editions.length - 1;

  return (
    <section
      id={id}
      aria-labelledby="edition-carousel-heading"
      className="dark relative bg-[#09090B] text-[#FAF9F6] border-b border-[rgba(250,249,246,0.10)] overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-[#C9A86A]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C9A86A]">
                {eyebrow}
              </span>
            </div>
            <h2
              id="edition-carousel-heading"
              className="font-serif font-normal text-[clamp(1.9rem,3.5vw,3.15rem)] leading-[1.1] tracking-[-0.025em] text-[#FAF9F6] pb-0.5 [text-wrap:balance]"
            >
              {heading}
            </h2>
          </div>

          <p className="font-sans text-sm sm:text-base text-[#D4D0C7] max-w-md leading-relaxed">
            {subheading}
          </p>
        </div>

        {/* Keyboard & Touch Horizontal Snap Carousel */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Signature K bookbinding editions"
          tabIndex={0}
          onKeyDown={handleRegionKeyDown}
          className="focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#C9A86A] rounded-[4px]"
        >
          <div
            ref={trackRef}
            data-testid="edition-carousel-track"
            className="flex gap-5 sm:gap-6 overflow-x-auto snap-x snap-mandatory pb-4 scroll-px-4"
          >
            {editions.map((edition, idx) => {
              const startingInr = resolveEditionStartingPrice(edition, liveRows);
              const isCurrent = idx === activeIndex;
              return (
                <article
                  key={edition.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  aria-current={isCurrent ? "true" : undefined}
                  className={`group shrink-0 w-[84vw] sm:w-[360px] md:w-[380px] snap-start rounded-[4px] border bg-[#121215] p-4 sm:p-5 flex flex-col justify-between transition-colors duration-200 motion-reduce:transition-none ${
                    isCurrent
                      ? "border-[#C9A86A]/60"
                      : "border-[rgba(250,249,246,0.12)] hover:border-[rgba(250,249,246,0.24)]"
                  }`}
                >
                  <div>
                    {/* Framed Plate Photo */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px] border border-[rgba(250,249,246,0.10)] bg-[#18181C] mb-4">
                      <Image
                        src={edition.coverSrc}
                        alt={edition.coverAlt}
                        fill
                        sizes="(min-width: 768px) 380px, 84vw"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#09090B]/80 via-transparent to-transparent pointer-events-none"
                      />
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark font-mono text-[10px] uppercase tracking-[0.16em] text-[#E5C384]">
                        {edition.materialHighlight}
                      </span>
                    </div>

                    {/* Title & Subtitle */}
                    <h3 className="font-serif font-normal text-2xl text-[#FAF9F6] pb-0.5">
                      {edition.title}
                    </h3>
                    <p className="font-sans text-xs sm:text-sm text-[#D4D0C7] leading-relaxed mt-1.5 min-h-[2.5rem]">
                      {edition.subtitle}
                    </p>

                    {/* Spec Metadata Ledger */}
                    <div className="mt-4 pt-3.5 border-t border-[rgba(250,249,246,0.08)] grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8E8A82]">
                          Format &amp; Volume
                        </span>
                        <span className="font-mono text-[#FAF9F6] tabular-nums mt-0.5 block">
                          {formatSize(edition.size)} · {edition.sheets} Spreads
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8E8A82]">
                          Studio Lead Time
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[#FAF9F6] tabular-nums mt-0.5">
                          <Clock className="w-3 h-3 text-[#C9A86A]" aria-hidden="true" />
                          <span>{edition.leadTimeDays} Days</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Starting Price & Inspect Specs Action */}
                  <div className="mt-5 pt-4 border-t border-[rgba(250,249,246,0.10)] flex items-center justify-between gap-3">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#8E8A82]">
                        Starting ({currency})
                      </span>
                      <span className="font-serif text-2xl text-[#FAF9F6] tabular-nums">
                        {formatPrice(startingInr)}
                      </span>
                    </div>

                    <button
                      ref={(el) => {
                        inspectRefs.current[edition.id] = el;
                      }}
                      type="button"
                      onClick={() => handleOpenSpecs(edition)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[2px] bg-surface-glass-dark hover:bg-[#C9A86A] text-[#FAF9F6] hover:text-[#09090B] border border-border-glass-dark hover:border-[#C9A86A] font-sans text-xs uppercase tracking-[0.14em] font-medium transition-colors duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                    >
                      <span>Inspect Specs</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Centered Prev / Next Hairline Controls & Slide Indicator */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => handleStep("prev")}
              disabled={isAtStart}
              aria-label="Previous edition"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] border border-[rgba(250,249,246,0.18)] bg-[#121215] text-[#FAF9F6] hover:border-[#C9A86A] hover:text-[#C9A86A] disabled:opacity-35 disabled:pointer-events-none transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <span
              aria-live="polite"
              className="font-mono text-xs uppercase tracking-[0.18em] text-[#D4D0C7] tabular-nums px-2"
            >
              {String(activeIndex + 1).padStart(2, "0")} / {String(editions.length).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={() => handleStep("next")}
              disabled={isAtEnd}
              aria-label="Next edition"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] border border-[rgba(250,249,246,0.18)] bg-[#121215] text-[#FAF9F6] hover:border-[#C9A86A] hover:text-[#C9A86A] disabled:opacity-35 disabled:pointer-events-none transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Edition Flipbook & Full Specs Modal */}
      <Modal
        isOpen={inspectedEdition !== null}
        onClose={handleCloseSpecs}
        maxWidthClassName="max-w-5xl"
        returnFocusRef={activeInspectTriggerRef}
        title={inspectedEdition ? `${inspectedEdition.title} — Edition Specification` : undefined}
        subtitle={
          inspectedEdition
            ? `${inspectedEdition.materialHighlight} · ${formatSize(inspectedEdition.size)} · ${inspectedEdition.leadTimeDays}-Day Lead Time`
            : undefined
        }
      >
        {inspectedEdition && (
          <div className="space-y-5">
            <Flipbook
              images={[...inspectedEdition.spreadImages]}
              width={450}
              height={320}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-[4px] bg-surface-gallery border border-hairline text-xs">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Stock &amp; Weight
                </span>
                <span className="font-sans font-medium text-ink-primary mt-0.5 block">
                  {inspectedEdition.materialHighlight}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Default Volume
                </span>
                <span className="font-mono font-medium text-ink-primary tabular-nums mt-0.5 block">
                  {inspectedEdition.sheets} Spreads ({inspectedEdition.sheets * 2} Pages)
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Starting Investment
                </span>
                <span className="font-mono font-medium text-accent-signature-text tabular-nums mt-0.5 block">
                  {formatPrice(resolveEditionStartingPrice(inspectedEdition, liveRows))}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
              <span className="inline-flex items-center gap-2 font-sans text-xs text-ink-muted">
                <Layers className="w-3.5 h-3.5 text-accent-signature-text" aria-hidden="true" />
                <span>Continuous flush-mount binding &amp; calibrated proofing included</span>
              </span>
              <Link
                href={buildPricingHrefFromSpec({
                  tier: inspectedEdition.tier,
                  collection: inspectedEdition.collection,
                  finish: inspectedEdition.finish,
                  size: inspectedEdition.size,
                  sheets: inspectedEdition.sheets,
                })}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 font-sans text-xs uppercase tracking-[0.14em] font-semibold transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Configure This Edition</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

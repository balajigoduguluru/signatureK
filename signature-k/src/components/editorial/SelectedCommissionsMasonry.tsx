"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Flipbook from "@/components/Flipbook";
import { Modal } from "@/components/Modal";
import { usePreferences } from "@/components/PreferencesProvider";
import { getPortfolioItems } from "@/lib/api/portfolio";
import {
  DEFAULT_SELECTED_COMMISSIONS,
  mergePortfolioCommissions,
  type SelectedCommissionItem,
} from "./catalogData";

export interface SelectedCommissionsMasonryProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  commissions?: readonly SelectedCommissionItem[];
}

export function SelectedCommissionsMasonry({
  id = "portfolio",
  eyebrow = "— SELECTED COMMISSIONS —",
  heading = "Heirloom editions bound for living archives.",
  subheading = "Each commissioned volume is opened spread by spread before dispatch. Select any edition to inspect its calibrated flipbook plates.",
  commissions,
}: SelectedCommissionsMasonryProps) {
  const { formatSize } = usePreferences();
  const [items, setItems] = useState<SelectedCommissionItem[]>(() =>
    commissions ? [...commissions] : [...DEFAULT_SELECTED_COMMISSIONS]
  );
  const [activeCommission, setActiveCommission] = useState<SelectedCommissionItem | null>(null);
  const activeTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (commissions) return;
    let cancelled = false;
    getPortfolioItems()
      .then((rows) => {
        if (!cancelled && rows.length > 0) {
          setItems(mergePortfolioCommissions(rows));
        }
      })
      .catch(() => {
        // Keep curated monograph commission plates if public portfolio endpoint is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [commissions]);

  const handleOpenFlipbook = useCallback(
    (item: SelectedCommissionItem, triggerButton: HTMLButtonElement | null) => {
      activeTriggerRef.current = triggerButton;
      setActiveCommission(item);
    },
    []
  );

  const handleCloseFlipbook = useCallback(() => {
    setActiveCommission(null);
    const trigger = activeTriggerRef.current;
    if (trigger && typeof document !== "undefined" && document.body.contains(trigger)) {
      window.requestAnimationFrame(() => {
        trigger.focus();
      });
    }
  }, []);

  const rowOne = items.slice(0, 3);
  const rowTwo = items.slice(3, 6);

  const renderCommissionTile = (
    item: SelectedCommissionItem,
    colSpanClass: string,
    aspectClass: string
  ) => (
    <article
      key={item.id}
      className={`${colSpanClass} group relative rounded-[4px] border border-hairline-strong bg-surface-elevated shadow-plate flex flex-col justify-between overflow-visible`}
    >
      {/* Photography Plate (selective arch mask on image wrapper only) */}
      <div className="p-3 sm:p-4 pb-0">
        <div
          className={`relative w-full ${aspectClass} overflow-hidden bg-[#09090B] border border-hairline ${
            item.isArched ? "rounded-t-[999px] rounded-b-[2px]" : "rounded-[3px]"
          }`}
        >
          <Image
            src={item.coverSrc}
            alt={item.coverAlt}
            fill
            sizes="(min-width: 1024px) 34vw, 92vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
          />

          {/* High-contrast bottom scrim ensuring >= 4.5:1 for overlay caption text */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/45 to-transparent pointer-events-none"
          />

          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E5C384] tabular-nums">
                {formatSize(item.formatSize)} · {item.spreadCount} Spreads
              </div>
              <h3 className="font-serif text-lg sm:text-xl text-[#FAF9F6] leading-snug pb-0.5 truncate">
                {item.coupleOrProject}
              </h3>
            </div>

            <button
              type="button"
              onClick={(e) => handleOpenFlipbook(item, e.currentTarget)}
              aria-label={`Inspect ${item.coupleOrProject} monograph in Flipbook`}
              className="shrink-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] bg-surface-glass-dark hover:bg-[#C9A86A] text-[#FAF9F6] hover:text-[#09090B] border border-border-glass-dark transition-colors duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Tactile Editorial Caption Strip */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-3">
        <span className="font-sans text-xs sm:text-sm text-ink-secondary truncate">
          {item.editionType}
        </span>
        <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
          {item.year}
        </span>
      </div>
    </article>
  );

  return (
    <section
      id={id}
      aria-labelledby="selected-commissions-heading"
      className="light bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Ruled Section Heading + Single Circular Monograph Stamp Accent */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
            </div>
            <h2
              id="selected-commissions-heading"
              className="font-serif font-normal text-[clamp(1.9rem,3.5vw,3.15rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 [text-wrap:balance]"
            >
              {heading}
            </h2>
            <p className="font-sans text-sm sm:text-base text-ink-secondary max-w-xl leading-relaxed mt-3">
              {subheading}
            </p>
          </div>

          {/* Single Non-Interactive Monograph Scroll/View Stamp Accent (Photography Framing Exception) */}
          <div className="flex items-center gap-5 shrink-0">
            <div
              aria-hidden="true"
              data-testid="monograph-circular-stamp"
              className="w-20 h-20 rounded-full bg-accent-signature text-[#09090B] border border-accent-signature-active flex flex-col items-center justify-center text-center shadow-plate select-none"
            >
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] font-semibold leading-tight">
                ARCHIVE
              </span>
              <span className="font-serif italic text-base leading-none my-0.5">
                S·K
              </span>
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] tabular-nums">
                2026
              </span>
            </div>

            <Link
              href="/portfolio"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-surface-elevated hover:bg-surface-gallery text-ink-primary border border-hairline-strong hover:border-accent-signature font-sans text-xs uppercase tracking-[0.14em] font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <span>Full Archive</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Asymmetric 2-Row Staggered Masonry Gallery */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
            {rowOne[0] && renderCommissionTile(rowOne[0], "md:col-span-4", "aspect-[3/4]")}
            {rowOne[1] && renderCommissionTile(rowOne[1], "md:col-span-5", "aspect-[4/3]")}
            {rowOne[2] && renderCommissionTile(rowOne[2], "md:col-span-3", "aspect-[3/4]")}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {rowTwo[0] && renderCommissionTile(rowTwo[0], "md:col-span-5", "aspect-[4/3]")}
            {rowTwo[1] && renderCommissionTile(rowTwo[1], "md:col-span-3", "aspect-[3/4]")}
            {rowTwo[2] && renderCommissionTile(rowTwo[2], "md:col-span-4", "aspect-[4/3]")}
          </div>
        </div>
      </div>

      {/* Real Flipbook Preview Modal with Deterministic Focus Restoration */}
      <Modal
        isOpen={activeCommission !== null}
        onClose={handleCloseFlipbook}
        maxWidthClassName="max-w-5xl"
        returnFocusRef={activeTriggerRef}
        title={activeCommission ? `${activeCommission.coupleOrProject} — Monograph Proof` : undefined}
        subtitle={
          activeCommission
            ? `${activeCommission.editionType} · ${formatSize(activeCommission.formatSize)} · ${activeCommission.spreadCount} Spreads (${activeCommission.year})`
            : undefined
        }
      >
        {activeCommission && (
          <div className="space-y-4">
            <Flipbook
              images={[...activeCommission.spreadImages]}
              width={460}
              height={330}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted tabular-nums">
                Archive Reference · {activeCommission.id}
              </span>
              <Link
                href={`/upload?size=${encodeURIComponent(activeCommission.formatSize)}&sheets=${activeCommission.spreadCount}`}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 font-sans text-xs uppercase tracking-[0.14em] font-semibold transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Commission Similar Edition</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

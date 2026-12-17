"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Clock,
  CheckCircle2,
  FileText,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  getTiers,
  getCollections,
  getFinishes,
  getSizes,
  getRate,
  MIN_SHEET_COUNT,
  MAX_SHEET_COUNT,
  DEFAULT_SHEET_COUNT,
  SHEET_PRESETS,
  clampSheetCount,
  calculateQuoteBreakdown,
  type PricingRow,
} from "@/lib/api/pricing";
import { usePreferences } from "@/components/PreferencesProvider";

export interface PriceCalculatorWidgetProps {
  rows: PricingRow[];
  initialTier?: string;
  initialCollection?: string;
  initialFinish?: string;
  initialSize?: string;
  initialSheets?: number;
}

function titleCase(value: string): string {
  return value
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function PriceCalculatorWidget({
  rows,
  initialTier,
  initialCollection,
  initialFinish,
  initialSize,
  initialSheets = DEFAULT_SHEET_COUNT,
}: PriceCalculatorWidgetProps) {
  const { t, formatPrice, formatSize, currency, unit } = usePreferences();

  const defaultTiers = getTiers(rows);
  const startTier = initialTier && defaultTiers.includes(initialTier) ? initialTier : defaultTiers[0] ?? "";
  const defaultCollections = getCollections(rows, startTier);
  const startCollection =
    initialCollection && defaultCollections.includes(initialCollection)
      ? initialCollection
      : defaultCollections[0] ?? "";
  const defaultFinishes = getFinishes(rows, startTier, startCollection);
  const startFinish =
    initialFinish && defaultFinishes.includes(initialFinish)
      ? initialFinish
      : defaultFinishes[0] ?? "";
  const defaultSizes = getSizes(rows, startTier, startCollection, startFinish);
  const startSize =
    initialSize && defaultSizes.includes(initialSize) ? initialSize : defaultSizes[0] ?? "";

  const [tier, setTier] = useState(startTier);
  const [collection, setCollection] = useState(startCollection);
  const [finish, setFinish] = useState(startFinish);
  const [size, setSize] = useState(startSize);
  const [sheetCount, setSheetCount] = useState(clampSheetCount(initialSheets));
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleTierChange = (nextTier: string) => {
    const nextCollections = getCollections(rows, nextTier);
    const nextCollection = nextCollections[0] ?? "";
    const nextFinishes = getFinishes(rows, nextTier, nextCollection);
    const nextFinish = nextFinishes[0] ?? "";
    const nextSizes = getSizes(rows, nextTier, nextCollection, nextFinish);

    setTier(nextTier);
    setCollection(nextCollection);
    setFinish(nextFinish);
    setSize(nextSizes[0] ?? "");
  };

  const handleCollectionChange = (nextCollection: string) => {
    const nextFinishes = getFinishes(rows, tier, nextCollection);
    const nextFinish = nextFinishes[0] ?? "";
    const nextSizes = getSizes(rows, tier, nextCollection, nextFinish);

    setCollection(nextCollection);
    setFinish(nextFinish);
    setSize(nextSizes[0] ?? "");
  };

  const handleFinishChange = (nextFinish: string) => {
    const nextSizes = getSizes(rows, tier, collection, nextFinish);
    const nextSize = nextSizes.includes(size) ? size : nextSizes[0] ?? "";
    setFinish(nextFinish);
    setSize(nextSize);
  };

  const handleReset = () => {
    setTier(startTier);
    setCollection(startCollection);
    setFinish(startFinish);
    setSize(startSize);
    setSheetCount(DEFAULT_SHEET_COUNT);
  };

  const tiers = getTiers(rows);
  const collections = getCollections(rows, tier);
  const finishes = getFinishes(rows, tier, collection);
  const sizes = getSizes(rows, tier, collection, finish);

  const breakdown = calculateQuoteBreakdown(rows, {
    tier,
    collection,
    finish,
    size,
    sheetCount,
  });

  const rate = breakdown.ratePerSheet;
  const estimatedTotal = breakdown.estimatedTotal;

  const quoteUrl = `/upload?tier=${encodeURIComponent(tier)}&collection=${encodeURIComponent(
    collection
  )}&finish=${encodeURIComponent(finish)}&size=${encodeURIComponent(size)}&sheets=${
    breakdown.sheetCount
  }`;

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Atelier Specification Controls (7 cols) */}
        <div className="lg:col-span-7 bg-surface-elevated border border-hairline rounded-[4px] p-6 sm:p-10 shadow-plate space-y-9 overflow-visible">
          {/* Header row with Reset */}
          <div className="flex items-center justify-between pb-4 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-signature-text block">
                Interactive Configurator
              </span>
              <h2 className="font-serif text-xl sm:text-2xl text-ink-primary font-medium mt-0.5 pb-0.5">
                Build Your Specification
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[2px] border border-hairline bg-surface-canvas text-ink-secondary hover:text-ink-primary hover:border-accent-signature/50 text-xs font-sans transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Format & Dimensions */}
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary">
                {t.pricing.formatSize} ({unit === "cm" ? "cm" : "in"})
              </label>
              <span className="text-[11px] text-ink-muted">Continuous Layflat Spreads</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {sizes.map((sz) => {
                const isSelected = size === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] py-3 px-3 font-sans text-xs font-medium tracking-wide uppercase transition-all motion-reduce:transition-none rounded-[2px] border cursor-pointer text-center tabular-nums focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                      isSelected
                        ? "bg-accent-signature text-ink-on-accent border-accent-signature-active font-semibold shadow-sm"
                        : "bg-surface-canvas text-ink-secondary border-hairline hover:border-accent-signature/50"
                    }`}
                  >
                    {formatSize(sz)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Design Tier & Collection Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Design Tier Select */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="design-tier-select"
                  className="block font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary"
                >
                  {t.pricing.designTier}
                </label>
              </div>
              <div className="relative">
                <select
                  id="design-tier-select"
                  value={tier}
                  onChange={(e) => handleTierChange(e.target.value)}
                  aria-label={t.pricing.designTier}
                  className="w-full min-h-[44px] appearance-none bg-surface-canvas border border-hairline rounded-[2px] px-4 py-3 font-sans text-sm text-ink-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature focus:border-accent-signature transition-colors cursor-pointer"
                >
                  {tiers.map((item) => (
                    <option key={item} value={item} className="bg-surface-elevated text-ink-primary">
                      {titleCase(item)}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-ink-muted">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
              <p className="text-[11px] text-ink-muted mt-1.5">Fine-art layout curation</p>
            </div>

            {/* Print Collection Select */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="collection-select"
                  className="block font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary"
                >
                  {t.pricing.collection}
                </label>
              </div>
              <div className="relative">
                <select
                  id="collection-select"
                  value={collection}
                  onChange={(e) => handleCollectionChange(e.target.value)}
                  aria-label={t.pricing.collection}
                  className="w-full min-h-[44px] appearance-none bg-surface-canvas border border-hairline rounded-[2px] px-4 py-3 font-sans text-sm text-ink-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature focus:border-accent-signature transition-colors cursor-pointer"
                >
                  {collections.map((c) => (
                    <option key={c} value={c} className="bg-surface-elevated text-ink-primary">
                      {titleCase(c)}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-ink-muted">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
              <p className="text-[11px] text-ink-muted mt-1.5">Archival cotton rag substrate</p>
            </div>
          </div>

          {/* Cover Finish / Material Selector + Interactive Finish Option Cards */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label
                htmlFor="finish-select"
                className="block font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary"
              >
                {t.pricing.finishMaterial}
              </label>
              <span className="text-[11px] text-ink-muted">Italian leather & Japanese silk</span>
            </div>

            {/* Synchronized Select Dropdown for keyboard/screen-reader & E2E parity */}
            <div className="relative mb-3">
              <select
                id="finish-select"
                value={finish}
                onChange={(e) => handleFinishChange(e.target.value)}
                aria-label={t.pricing.finishMaterial}
                className="w-full min-h-[44px] appearance-none bg-surface-canvas border border-hairline rounded-[2px] px-4 py-3 font-sans text-sm text-ink-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature focus:border-accent-signature transition-colors cursor-pointer"
              >
                {finishes.map((f) => {
                  const finishRate = getRate(rows, tier, collection, f, size);
                  return (
                    <option key={f} value={f} className="bg-surface-elevated text-ink-primary">
                      {titleCase(f)}{" "}
                      {finishRate !== null ? `(${formatPrice(finishRate)} / ${t.pricing.perSheet})` : ""}
                    </option>
                  );
                })}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-ink-muted">
                <ChevronRight className="w-4 h-4 rotate-90" />
              </div>
            </div>

            {/* Interactive Finish Swatch Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Finish options">
              {finishes.map((f) => {
                const isSelected = finish === f;
                const finishRate = getRate(rows, tier, collection, f, size);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => handleFinishChange(f)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-[2px] border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                      isSelected
                        ? "bg-accent-signature/15 border-accent-signature text-ink-primary"
                        : "bg-surface-canvas border-hairline text-ink-secondary hover:border-accent-signature/40"
                    }`}
                  >
                    <span className="font-sans text-xs font-medium">{titleCase(f)}</span>
                    <span className="font-mono text-xs tabular-nums text-accent-signature-text font-medium">
                      {finishRate !== null ? `${formatPrice(finishRate)}/sh` : "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Spreads / Sheet Count Controls */}
          <div className="pt-2 border-t border-hairline">
            <div className="flex flex-wrap justify-between items-end gap-4 mb-4">
              <div>
                <label
                  htmlFor="spreads-slider"
                  className="block font-sans text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary"
                >
                  {t.pricing.spreadsSheets}
                </label>
                <span className="text-[11px] text-ink-muted tabular-nums">
                  Approx. {breakdown.estimatedPhotosMin}–{breakdown.estimatedPhotosMax} curated photographs ({breakdown.pageCount} pages)
                </span>
              </div>

              {/* Direct Stepper + Numeric Input */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSheetCount((c) => clampSheetCount(c - 1))}
                  disabled={sheetCount <= MIN_SHEET_COUNT}
                  aria-label="Decrease sheet count"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] bg-surface-canvas border border-hairline text-ink-primary hover:border-accent-signature disabled:opacity-40 cursor-pointer transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={MIN_SHEET_COUNT}
                  max={MAX_SHEET_COUNT}
                  value={sheetCount}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) setSheetCount(clampSheetCount(parsed));
                  }}
                  aria-label="Sheet count value"
                  className="w-20 min-h-[44px] px-2 text-center bg-surface-canvas border border-hairline rounded-[2px] font-mono text-base font-medium text-ink-primary tabular-nums focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                />
                <button
                  type="button"
                  onClick={() => setSheetCount((c) => clampSheetCount(c + 1))}
                  disabled={sheetCount >= MAX_SHEET_COUNT}
                  aria-label="Increase sheet count"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] bg-surface-canvas border border-hairline text-ink-primary hover:border-accent-signature disabled:opacity-40 cursor-pointer transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <input
              id="spreads-slider"
              type="range"
              min={MIN_SHEET_COUNT}
              max={MAX_SHEET_COUNT}
              value={sheetCount}
              onChange={(e) => setSheetCount(clampSheetCount(parseInt(e.target.value, 10)))}
              aria-label={t.pricing.spreadsSheets}
              className="w-full h-2 bg-surface-canvas rounded-[2px] appearance-none cursor-pointer accent-accent-signature focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            />
            <div className="flex justify-between text-[10px] text-ink-muted mt-1.5 font-mono tabular-nums">
              <span>{MIN_SHEET_COUNT} Spreads</span>
              <span>50 Spreads</span>
              <span>{MAX_SHEET_COUNT} Spreads</span>
            </div>

            {/* Quick Spread Presets */}
            <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Sheet count presets">
              {SHEET_PRESETS.map((preset) => {
                const isActive = sheetCount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSheetCount(preset)}
                    aria-pressed={isActive}
                    className={`min-h-[44px] px-3 py-1.5 rounded-[2px] border font-mono text-xs tabular-nums transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                      isActive
                        ? "bg-accent-signature text-ink-on-accent border-accent-signature-active font-semibold"
                        : "bg-surface-canvas text-ink-secondary border-hairline hover:border-accent-signature/50"
                    }`}
                  >
                    {preset} Sheets
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Live Specification & Quote Receipt Panel (5 cols) */}
        <div className="lg:col-span-5 sticky top-28 space-y-4">
          <div className="bg-surface-elevated border border-hairline rounded-[4px] p-6 sm:p-8 shadow-monograph relative overflow-visible">
            {/* Atelier Header */}
            <div className="flex items-center justify-between pb-5 border-b border-hairline">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-signature" />
                <span className="text-xs font-serif tracking-wider uppercase text-ink-primary font-medium">
                  Atelier Specification Receipt
                </span>
              </div>
              <span className="text-[10px] font-mono tracking-widest uppercase px-2 py-0.5 rounded-[2px] bg-status-info-bg border border-status-info-border text-status-info-fg">
                Live Estimate
              </span>
            </div>

            {/* Investment Total */}
            <div className="py-6 border-b border-hairline">
              <span className="block font-sans text-[11px] uppercase tracking-[0.18em] text-ink-muted mb-2">
                {t.pricing.estimatedInvestment} ({currency})
              </span>

              <div className="min-h-[56px] flex items-baseline gap-3">
                <AnimatePresence mode="popLayout">
                  {estimatedTotal !== null ? (
                    <motion.div
                      key={`${estimatedTotal}-${currency}`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="font-serif text-4xl sm:text-5xl text-ink-primary leading-none tabular-nums pb-0.5"
                    >
                      {formatPrice(estimatedTotal)}
                    </motion.div>
                  ) : (
                    <motion.p
                      key="unavailable"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="font-sans text-sm text-ink-muted"
                    >
                      {t.pricing.rateUnavailable}
                    </motion.p>
                  )}
                </AnimatePresence>
                {rate !== null && (
                  <span className="text-xs text-ink-muted font-sans tabular-nums">
                    ({formatPrice(rate)} / {t.pricing.perSheet})
                  </span>
                )}
              </div>

              {rate !== null && estimatedTotal !== null && (
                <p className="font-mono text-[11px] text-ink-muted mt-2 tabular-nums">
                  {formatPrice(rate)} × {sheetCount} sheets = {formatPrice(estimatedTotal)}
                </p>
              )}
            </div>

            {/* Itemized Specification Breakdown */}
            <div className="py-5 border-b border-hairline space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-ink-muted">Format Dimensions</span>
                <span className="font-medium text-ink-primary tabular-nums">{formatSize(size)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-muted">Design Tier</span>
                <span className="font-medium text-ink-primary">{titleCase(tier)} Layout</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-muted">Paper & Collection</span>
                <span className="font-medium text-ink-primary">{titleCase(collection)} Edition</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-muted">Cover & Binding</span>
                <span className="font-medium text-ink-primary">{titleCase(finish)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-muted">Spreads Volume</span>
                <span className="font-medium text-ink-primary tabular-nums">
                  {sheetCount} Sheets ({breakdown.pageCount} Pages)
                </span>
              </div>
            </div>

            {/* Turnaround & Archival Quality */}
            <div className="py-4 space-y-2 text-[11px] text-ink-muted">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-accent-signature flex-shrink-0" />
                <span>Typical Studio Turnaround: 10–14 Business Days</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent-signature flex-shrink-0" />
                <span>Continuous flush-mount layflat binding included</span>
              </div>
            </div>

            {/* Primary CTA */}
            {estimatedTotal !== null && (
              <div className="pt-3">
                <Link
                  href={quoteUrl}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-4 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 text-xs uppercase tracking-[0.16em] font-semibold transition-all shadow-plate hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none cursor-pointer text-center focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                >
                  <span>{t.pricing.requestQuote}</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            {/* Tax & Partner Disclaimer */}
            <p className="font-sans text-[11px] text-ink-muted mt-4 text-center leading-relaxed">
              {t.pricing.taxDisclaimer}
            </p>
          </div>

          {/* Patron Privacy Note */}
          <div className="p-4 rounded-[4px] bg-surface-elevated/60 border border-hairline text-xs text-ink-muted flex items-start gap-3">
            <FileText className="w-4 h-4 text-accent-signature mt-0.5 flex-shrink-0" />
            <p className="text-[11px] leading-relaxed">
              Submitting a quote request reserves your production slot. You can review digital proofs before any binding begins.
            </p>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM PRICE BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--z-sticky,50)] bg-surface-elevated/95 backdrop-blur-md border-t border-hairline px-4 py-3 shadow-monograph">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-muted font-sans">
              Estimated Total ({currency})
            </div>
            <div className="font-serif text-xl font-medium text-ink-primary tabular-nums">
              {estimatedTotal !== null ? formatPrice(estimatedTotal) : "—"}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen((v) => !v)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-[2px] border border-hairline text-ink-secondary hover:text-ink-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              aria-label={mobileDrawerOpen ? "Hide Breakdown" : "View Breakdown"}
            >
              {mobileDrawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>

            {estimatedTotal !== null && (
              <Link
                href={quoteUrl}
                className="min-h-[44px] inline-flex items-center px-4 py-2.5 rounded-[2px] bg-accent-signature text-ink-on-accent border border-accent-signature-active/40 text-xs uppercase tracking-wider font-semibold whitespace-nowrap focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                {t.pricing.requestQuote}
              </Link>
            )}
          </div>
        </div>

        {/* Expandable Mobile Spec Drawer */}
        {mobileDrawerOpen && (
          <div className="pt-3 mt-3 border-t border-hairline text-xs text-ink-muted space-y-1.5 animate-fade-in motion-reduce:animate-none">
            <div className="flex justify-between">
              <span>Format:</span>
              <span className="font-medium text-ink-primary tabular-nums">{formatSize(size)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tier:</span>
              <span className="font-medium text-ink-primary">{titleCase(tier)}</span>
            </div>
            <div className="flex justify-between">
              <span>Material:</span>
              <span className="font-medium text-ink-primary">{titleCase(finish)}</span>
            </div>
            <div className="flex justify-between">
              <span>Volume:</span>
              <span className="font-medium text-ink-primary tabular-nums">{sheetCount} Spreads</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

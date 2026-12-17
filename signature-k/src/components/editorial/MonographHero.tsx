"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import {
  HERO_ALBUM_SIZES,
  HERO_SPREAD_OPTIONS,
  HERO_TRUST_MARKERS,
  estimateQuickConfigureTotal,
  buildPricingConfiguratorHref,
} from "./heroConfig";

export function MonographHero() {
  const { formatPrice, formatSize, currency } = usePreferences();
  const [selectedSize, setSelectedSize] = useState<string>(HERO_ALBUM_SIZES[2].id);
  const [selectedSheets, setSelectedSheets] = useState<number>(30);

  const indicativeTotal = estimateQuickConfigureTotal(selectedSize, selectedSheets);
  const configuratorHref = buildPricingConfiguratorHref({
    size: selectedSize,
    sheets: selectedSheets,
  });

  return (
    <section
      id="atelier-hero"
      aria-labelledby="monograph-hero-heading"
      className="relative min-h-[88svh] bg-[#09090B] text-[#FAF9F6] flex flex-col justify-between pt-28 sm:pt-32 pb-8 sm:pb-12 overflow-x-clip"
    >
      {/* Atmospheric umber vignette & full-bleed dark editorial substrate */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 72% 38%, rgba(201, 168, 106, 0.08), transparent 65%), linear-gradient(180deg, #09090B 0%, #09090B 56%, var(--surface-mat-umber) 92%, #09090B 100%)",
        }}
      />

      {/* Primary Hero Composition */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 my-auto py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Depth-Layered Editorial Copy Column (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="inline-flex items-center gap-3 mb-5">
              <span aria-hidden="true" className="w-8 h-px bg-[#C9A86A]" />
              <span className="font-sans text-[11px] sm:text-xs uppercase tracking-[0.22em] font-medium text-[#C9A86A]">
                Fine Art Heirloom Bookbinding
              </span>
            </div>

            <h1
              id="monograph-hero-heading"
              className="font-serif font-normal text-[clamp(2.5rem,5vw,4.75rem)] leading-[1.08] tracking-[-0.03em] text-[#FAF9F6] pb-1 mb-6 [text-wrap:balance]"
            >
              Crafted to outlive{" "}
              <span className="italic font-normal text-[#C9A86A]">a century</span> of memories.
            </h1>

            <p className="font-sans text-base sm:text-lg text-[#D4D0C7] leading-relaxed max-w-xl mb-8">
              Hand-bound in our atelier for master photographers and discerning couples. Continuous flush-mount spreads, 800 gsm museum cotton rag, and archival pigment inks built to endure across generations.
            </p>

            {/* Dual Editorial CTAs */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/upload"
                className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-7 py-3.5 rounded-[2px] bg-[#C9A86A] hover:bg-[#D8B779] text-[#09090B] border border-[#B89758]/40 font-sans text-xs uppercase tracking-[0.15em] font-semibold transition-all duration-150 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
              >
                <span>Request Private Quote</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href="/pricing"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3.5 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark hover:border-[#C9A86A]/70 text-[#FAF9F6] font-sans text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
              >
                <span>View Editions</span>
              </Link>
            </div>
          </div>

          {/* Priority Monograph Photograph Plate (5 cols) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <figure className="relative w-full max-w-[460px] rounded-[4px] border border-border-glass-dark bg-[#121215] shadow-monograph group">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[3px]">
                <Image
                  src="/luxury_album_dark.png"
                  alt="Hand-bound Signature K archival wedding monograph in obsidian linen and copper foil"
                  fill
                  priority
                  sizes="(min-width: 1024px) 460px, 92vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-[#09090B]/20 pointer-events-none"
                />
                <figcaption className="absolute bottom-4 left-4 right-4 p-3.5 rounded-[4px] bg-surface-glass-dark border border-border-glass-dark backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm text-[#FAF9F6] pb-0.5">
                      Luxe Edition Monograph
                    </span>
                    <span className="font-mono text-[11px] text-[#C9A86A] tabular-nums">
                      {formatSize("12x36")}
                    </span>
                  </div>
                  <p className="font-sans text-[11px] text-[#D4D0C7] mt-1">
                    Flush-mount silk spine with debossed metallic foil titling.
                  </p>
                </figcaption>
              </div>
            </figure>
          </div>
        </div>
      </div>

      {/* Bottom Utility Dock: Trust Markers (Left) + Quick Configurator Card (Right) */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-6 border-t border-border-glass-dark">
          {/* Bottom-Left Glass Trust Markers */}
          <div className="lg:col-span-7 flex flex-wrap gap-3" aria-label="Atelier craft standards">
            {HERO_TRUST_MARKERS.map((marker) => (
              <div
                key={marker.title}
                className="px-4 py-2.5 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark"
              >
                <div className="font-sans text-xs font-medium text-[#FAF9F6]">
                  {marker.title}
                </div>
                <div className="font-mono text-[11px] text-[#D4D0C7] mt-0.5">
                  {marker.detail}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom-Right Quick Configurator Card (static backdrop-blur surface, zero animated transform) */}
          <div className="lg:col-span-5">
            <div className="rounded-[4px] bg-surface-glass-dark border border-border-glass-dark backdrop-blur-md p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C9A86A]">
                  Quick Configurator
                </span>
                <span className="font-mono text-xs text-[#FAF9F6] tabular-nums">
                  Est. {formatPrice(indicativeTotal)}{" "}
                  <span className="text-[#D4D0C7] text-[10px]">({currency})</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
                <div className="sm:col-span-5">
                  <label htmlFor="hero-size-select" className="sr-only">
                    Album Size
                  </label>
                  <select
                    id="hero-size-select"
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                    aria-label="Quick Configurator Album Size"
                    className="w-full min-h-[44px] px-3 py-2 rounded-[2px] bg-[#09090B]/80 border border-border-glass-dark text-xs font-sans text-[#FAF9F6] tabular-nums focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A] cursor-pointer"
                  >
                    {HERO_ALBUM_SIZES.map((option) => (
                      <option key={option.id} value={option.id} className="bg-[#121215] text-[#FAF9F6]">
                        {formatSize(option.id)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="hero-spreads-select" className="sr-only">
                    Spread Count
                  </label>
                  <select
                    id="hero-spreads-select"
                    value={selectedSheets}
                    onChange={(e) => setSelectedSheets(Number(e.target.value))}
                    aria-label="Quick Configurator Spread Count"
                    className="w-full min-h-[44px] px-3 py-2 rounded-[2px] bg-[#09090B]/80 border border-border-glass-dark text-xs font-mono text-[#FAF9F6] tabular-nums focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A] cursor-pointer"
                  >
                    {HERO_SPREAD_OPTIONS.map((count) => (
                      <option key={count} value={count} className="bg-[#121215] text-[#FAF9F6]">
                        {count} Spreads
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <Link
                    href={configuratorHref}
                    className="w-full h-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-[#C9A86A] hover:bg-[#D8B779] text-[#09090B] border border-[#B89758]/40 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                  >
                    <span>Configure</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sentinel at the hero base for scroll polarity observer and anchor navigation */}
      <div id="hero-sentinel" aria-hidden="true" className="w-full h-px pointer-events-none" />
    </section>
  );
}

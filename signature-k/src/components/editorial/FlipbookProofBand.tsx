"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import Flipbook from "@/components/Flipbook";
import { CLIENT_VIGNETTES, FLIPBOOK_PROOF_SPREADS } from "./closingData";

export interface FlipbookProofBandProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  spreads?: readonly string[];
}

export function FlipbookProofBand({
  id = "proofing-experience",
  eyebrow = "— STUDIO OS PROOFING —",
  heading = "Inspect every spread before a single sheet meets ink.",
  subheading = "Review continuous lay-flat layouts inside an interactive darkroom proofing room—annotated spread by spread prior to binding sign-off.",
  spreads = FLIPBOOK_PROOF_SPREADS,
}: FlipbookProofBandProps) {
  const [clientMounted, setClientMounted] = useState(false);

  useEffect(() => {
    const idRaf = window.requestAnimationFrame(() => setClientMounted(true));
    return () => window.cancelAnimationFrame(idRaf);
  }, []);

  const leftVignettes = CLIENT_VIGNETTES.slice(0, 2);
  const rightVignettes = CLIENT_VIGNETTES.slice(2, 4);

  return (
    <section
      id={id}
      aria-labelledby="flipbook-proof-heading"
      className="dark relative bg-[#09090B] text-[#FAF9F6] border-b border-[rgba(250,249,246,0.08)] overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Centered Header */}
        <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-3 mb-3">
            <span aria-hidden="true" className="w-6 h-px bg-[#C9A86A]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C9A86A]">
              {eyebrow}
            </span>
            <span aria-hidden="true" className="w-6 h-px bg-[#C9A86A]" />
          </div>
          <h2
            id="flipbook-proof-heading"
            className="font-serif font-normal text-[clamp(1.9rem,3.5vw,3.15rem)] leading-[1.1] tracking-[-0.025em] text-[#FAF9F6] pb-0.5 [text-wrap:balance]"
          >
            {heading}
          </h2>
          <p className="font-sans text-sm sm:text-base text-[#D4D0C7] leading-relaxed mt-3">
            {subheading}
          </p>
        </div>

        {/* Tablet/Booklet Showcase Flanked by Client Vignette Thumbnails */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          {/* Left Flank Vignettes */}
          <div className="hidden xl:flex xl:col-span-2 flex-col gap-5">
            {leftVignettes.map((vig) => (
              <figure
                key={vig.id}
                className="rounded-[4px] border border-border-glass-dark bg-surface-glass-dark p-2 shadow-plate"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#121215]">
                  <Image
                    src={vig.src}
                    alt={vig.alt}
                    fill
                    sizes="180px"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="pt-2 px-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#D4D0C7] tabular-nums">
                  <span>{vig.code}</span>
                  <span className="text-[#C9A86A]">ICC OK</span>
                </figcaption>
              </figure>
            ))}
          </div>

          {/* Center Tablet / Proofing Frame */}
          <div className="xl:col-span-8">
            <div className="rounded-[4px] border border-border-glass-dark bg-[#121215] p-3 sm:p-5 shadow-monograph">
              {/* Minimal Utilitarian Device Header Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[rgba(250,249,246,0.08)]">
                <div className="flex items-center gap-2.5 text-xs">
                  <BookOpen className="w-4 h-4 text-[#C9A86A]" aria-hidden="true" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FAF9F6]">
                    Studio OS · Proof Viewer
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-[2px] bg-status-info-bg text-status-info-fg border border-status-info-border font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                    Interactive Preview
                  </span>
                  <Link
                    href="/portal/orders"
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-[2px] border border-border-glass-dark bg-surface-glass-dark hover:border-[#C9A86A] text-[11px] font-sans text-[#FAF9F6] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                  >
                    <span>Portal Room</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Flipbook Interactive Teaser */}
              {clientMounted ? (
                <Flipbook images={[...spreads]} width={440} height={310} />
              ) : (
                <div className="relative aspect-[16/10] w-full rounded-[4px] border border-hairline bg-[#09090B] overflow-hidden flex items-center justify-center">
                  <Image
                    src={spreads[0] ?? "/luxury_album_dark.png"}
                    alt="Signature K interactive monograph spread preview"
                    fill
                    sizes="(min-width: 1280px) 840px, 94vw"
                    className="object-cover object-center opacity-80"
                  />
                  <div className="relative z-10 px-4 py-2 rounded-[2px] bg-surface-glass-dark border border-border-glass-dark font-mono text-xs uppercase tracking-[0.16em] text-[#FAF9F6]">
                    Loading Interactive Proofing Spreads…
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Flank Vignettes */}
          <div className="hidden xl:flex xl:col-span-2 flex-col gap-5">
            {rightVignettes.map((vig) => (
              <figure
                key={vig.id}
                className="rounded-[4px] border border-border-glass-dark bg-surface-glass-dark p-2 shadow-plate"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#121215]">
                  <Image
                    src={vig.src}
                    alt={vig.alt}
                    fill
                    sizes="180px"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="pt-2 px-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#D4D0C7] tabular-nums">
                  <span>{vig.code}</span>
                  <span className="text-[#C9A86A]">SIGNED</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { DEFAULT_ATELIER_FAQS, type AtelierFaqItem } from "./closingData";

export interface AtelierFaqSplitProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  faqs?: readonly AtelierFaqItem[];
  imageSrc?: string;
  imageAlt?: string;
}

export function AtelierFaqSplit({
  id = "faq",
  eyebrow = "— FREQUENTLY ASKED —",
  heading = "Quiet answers on permanence & craft.",
  subheading = "Everything couples and photography studios ask before entrusting their flagship negatives to our bindery.",
  faqs = DEFAULT_ATELIER_FAQS,
  imageSrc = "/hero_bg_2.jpg",
  imageAlt = "Hand-bound archival wedding monograph and linen bookcloth swatches arranged on a quiet stone surface",
}: AtelierFaqSplitProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleToggle = (itemId: string) => {
    setOpenId((prev) => (prev === itemId ? null : itemId));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number, itemId: string) => {
    const count = faqs.length;
    if (count === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (idx + 1) % count;
      triggerRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = (idx - 1 + count) % count;
      triggerRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      triggerRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      triggerRefs.current[count - 1]?.focus();
    } else if (e.key === "Escape" && openId === itemId) {
      e.preventDefault();
      setOpenId(null);
    }
  };

  return (
    <section
      id={id}
      aria-labelledby="atelier-faq-heading"
      className="light bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Column: Ruled Eyebrow + Accessible Hairline Accordion (7 cols) */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
            </div>

            <h2
              id="atelier-faq-heading"
              className="font-serif font-normal text-[clamp(1.9rem,3.5vw,3.15rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 mb-3 [text-wrap:balance]"
            >
              {heading}
            </h2>

            <p className="font-sans text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl mb-10">
              {subheading}
            </p>

            {/* Hairline Bottom-Ruled Accordion */}
            <div className="border-t border-hairline divide-y divide-hairline">
              {faqs.map((item, idx) => {
                const isOpen = openId === item.id;
                const triggerId = `faq-trigger-${item.id}`;
                const panelId = `faq-panel-${item.id}`;

                return (
                  <div key={item.id} className="border-b border-hairline last:border-b-0">
                    <h3>
                      <button
                        ref={(el) => {
                          triggerRefs.current[idx] = el;
                        }}
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => handleToggle(item.id)}
                        onKeyDown={(e) => handleKeyDown(e, idx, item.id)}
                        className="w-full min-h-[56px] py-4 sm:py-5 px-1 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px]"
                      >
                        <span className="flex items-baseline gap-3.5 min-w-0">
                          <span className="font-mono text-[11px] text-accent-signature-text tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-serif text-lg sm:text-xl text-ink-primary group-hover:text-accent-signature-text transition-colors motion-reduce:transition-none pb-0.5">
                            {item.question}
                          </span>
                        </span>

                        <span
                          aria-hidden="true"
                          className="shrink-0 w-7 h-7 rounded-[2px] border border-hairline-strong bg-surface-elevated inline-flex items-center justify-center text-ink-primary group-hover:border-accent-signature transition-colors motion-reduce:transition-none"
                        >
                          {isOpen ? (
                            <Minus className="w-3.5 h-3.5 text-accent-signature-text" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>
                    </h3>

                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        className="pb-5 pl-8 sm:pl-9 pr-4 text-sm sm:text-base font-sans text-ink-secondary leading-relaxed transition-opacity duration-150 motion-reduce:transition-none"
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Tall Studio Still-Life Photograph (5 cols) */}
          <div className="lg:col-span-5">
            <figure className="rounded-[4px] border border-hairline-strong bg-surface-elevated shadow-plate overflow-hidden group">
              <div className="relative aspect-[4/5] w-full bg-surface-gallery overflow-hidden">
                <Image
                  src={imageSrc}
                  alt={imageAlt}
                  fill
                  sizes="(min-width: 1024px) 38vw, 92vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none"
                />
              </div>
              <figcaption className="px-4 py-3 border-t border-hairline bg-surface-elevated flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-signature-text tabular-nums">
                  PLATE 09 · MATERIAL ARCHIVE
                </span>
                <span className="font-sans text-xs text-ink-muted">
                  Linen &amp; Acid-Free Millboard
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}

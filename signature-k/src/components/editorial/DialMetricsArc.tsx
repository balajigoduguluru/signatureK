"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  DEFAULT_DIAL_KPIS,
  DEFAULT_DIAL_SPREADS,
  type DialKpiMetric,
  type DialSpreadPlate,
} from "./editorialData";

export interface DialMetricsArcProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  missionStatement?: string;
  ctaLabel?: string;
  ctaHref?: string;
  spreads?: readonly DialSpreadPlate[];
  kpis?: readonly DialKpiMetric[];
}

const FAN_TRANSFORM_CLASSES: readonly string[] = [
  "sm:-rotate-[14deg] sm:translate-y-7",
  "sm:-rotate-[7deg] sm:translate-y-2.5",
  "sm:rotate-0 sm:translate-y-0 z-10",
  "sm:rotate-[7deg] sm:translate-y-2.5",
  "sm:rotate-[14deg] sm:translate-y-7",
];

interface DialTick {
  key: string;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  isCenter: boolean;
  isMajor: boolean;
}

const DIAL_CX = 360;
const DIAL_CY = 182;
const DIAL_RADIUS = 166;
const DIAL_TICK_COUNT = 37;

const DIAL_TICKS: readonly DialTick[] = Array.from({ length: DIAL_TICK_COUNT }, (_, idx) => {
  const angleDeg = 180 - idx * 5;
  const rad = (angleDeg * Math.PI) / 180;
  const isCenter = idx === 18;
  const isMajor = idx % 6 === 0;
  const tickLength = isCenter ? 18 : isMajor ? 12 : 7;
  const rOuter = DIAL_RADIUS;
  const rInner = DIAL_RADIUS - tickLength;

  return {
    key: `tick-${idx}`,
    x1: (DIAL_CX + rInner * Math.cos(rad)).toFixed(2),
    y1: (DIAL_CY - rInner * Math.sin(rad)).toFixed(2),
    x2: (DIAL_CX + rOuter * Math.cos(rad)).toFixed(2),
    y2: (DIAL_CY - rOuter * Math.sin(rad)).toFixed(2),
    isCenter,
    isMajor,
  };
});

export function DialMetricsArc({
  id = "process",
  eyebrow = "CALIBRATED BINDERY LEDGER",
  heading = "Precision measured in microns, not hype.",
  missionStatement = "Every Signature K edition moves through seven inspected craft stations—from pigment linearization to hand-turned corner pleating—tracked live inside your client proofing suite.",
  ctaLabel = "Explore Process",
  ctaHref = "/services",
  spreads = DEFAULT_DIAL_SPREADS,
  kpis = DEFAULT_DIAL_KPIS,
}: DialMetricsArcProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      const idRaf = window.requestAnimationFrame(() => setRevealed(true));
      return () => window.cancelAnimationFrame(idRaf);
    }

    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.18 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      data-revealed={revealed ? "true" : "false"}
      aria-labelledby="dial-metrics-heading"
      className="light bg-surface-elevated text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* 5 Fanned Editorial Spread Thumbnails */}
        <div
          aria-label="Signature monograph spread fan"
          className={`flex items-end justify-center gap-2 sm:gap-3.5 md:gap-4 mb-2 sm:mb-4 transition-transform duration-700 ease-out motion-reduce:transform-none! motion-reduce:transition-none ${
            revealed ? "translate-y-0" : "translate-y-3"
          }`}
        >
          {spreads.slice(0, 5).map((spread, index) => {
            const fanClass = FAN_TRANSFORM_CLASSES[index] ?? "";
            return (
              <figure
                key={spread.id}
                className={`relative shrink-0 w-[56px] sm:w-[104px] md:w-[132px] lg:w-[152px] rounded-[4px] border border-hairline-strong bg-surface-gallery shadow-plate overflow-hidden transition-transform duration-700 ease-out motion-reduce:transform-none! motion-reduce:transition-none ${fanClass}`}
              >
                <div className="relative aspect-[3/4] w-full">
                  <Image
                    src={spread.src}
                    alt={spread.alt}
                    fill
                    sizes="(min-width: 1024px) 152px, (min-width: 640px) 104px, 56px"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="hidden sm:flex items-center justify-between px-2 py-1.5 bg-surface-elevated border-t border-hairline">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted tabular-nums truncate">
                    {spread.label}
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* Crisp Semicircular Tick-Mark Ruler + Centered Mission Statement */}
        <div className="relative max-w-[760px] mx-auto pt-4 sm:pt-6">
          <svg
            viewBox="0 0 720 194"
            aria-hidden="true"
            className="w-full h-auto block pointer-events-none select-none"
          >
            {/* Outer Semicircular Hairline Arc */}
            <path
              d="M 194 182 A 166 166 0 0 1 526 182"
              fill="none"
              stroke="rgba(18, 18, 20, 0.16)"
              strokeWidth={1}
            />

            {/* 37 Radial 1px Tick Marks + Active Compass Notch */}
            {DIAL_TICKS.map((tick) => (
              <line
                key={tick.key}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                stroke={
                  tick.isCenter
                    ? "var(--accent-signature)"
                    : tick.isMajor
                      ? "rgba(18, 18, 20, 0.32)"
                      : "rgba(18, 18, 20, 0.16)"
                }
                strokeWidth={tick.isCenter ? 1.5 : 1}
              />
            ))}

            {/* Center Compass Notch Marker */}
            <rect
              x="357"
              y="7"
              width="6"
              height="6"
              rx="1"
              fill="var(--accent-signature)"
            />
          </svg>

          {/* Centered Mission Statement Nested Cleanly Below Crown */}
          <div className="relative -mt-12 sm:-mt-24 md:-mt-28 pb-10 sm:pb-12 text-center px-3 sm:px-8">
            <div className="inline-flex items-center gap-2.5 mb-3">
              <span aria-hidden="true" className="w-5 h-px bg-accent-signature" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
                {eyebrow}
              </span>
              <span aria-hidden="true" className="w-5 h-px bg-accent-signature" />
            </div>

            <h2
              id="dial-metrics-heading"
              className="font-serif font-normal text-[clamp(1.75rem,3.2vw,2.85rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 mb-4 [text-wrap:balance]"
            >
              {heading}
            </h2>

            <p className="font-sans text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl mx-auto mb-7">
              {missionStatement}
            </p>

            <Link
              href={ctaHref}
              className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-6 py-3 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 font-sans text-xs uppercase tracking-[0.15em] font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* 4-Column Tabular-Nums KPI Ledger */}
        <div
          role="list"
          aria-label="Signature K atelier key metrics"
          className="max-w-[1160px] mx-auto grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline border border-hairline bg-surface-canvas rounded-[4px]"
        >
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              role="listitem"
              className="px-5 py-6 sm:px-7 sm:py-8 flex flex-col justify-between gap-2"
            >
              <div className="font-serif font-normal text-[clamp(2rem,3vw,2.75rem)] leading-none tracking-[-0.02em] text-ink-primary tabular-nums pb-0.5">
                {kpi.value}
              </div>
              <div>
                <div className="font-sans text-xs sm:text-sm font-medium text-ink-primary">
                  {kpi.label}
                </div>
                {kpi.detail && (
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted mt-1">
                    {kpi.detail}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

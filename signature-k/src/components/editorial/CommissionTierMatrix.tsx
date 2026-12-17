"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import { getPricing, type PricingRow } from "@/lib/api/pricing";
import {
  buildPricingHrefFromSpec,
  DEFAULT_COMMISSION_TIERS,
  resolveTierPackagePrice,
  type CommissionTierPackage,
} from "./catalogData";

export interface CommissionTierMatrixProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  tiers?: readonly CommissionTierPackage[];
  pricingRows?: readonly PricingRow[];
}

export function CommissionTierMatrix({
  id = "packages",
  eyebrow = "— COMMISSION PACKAGES —",
  heading = "Three commission tiers, priced transparently.",
  subheading = "Every commission includes private spread curation, ICC soft-proofing in Studio OS, and insured packaging. Select a tier to customize dimensions and finishes.",
  tiers = DEFAULT_COMMISSION_TIERS,
  pricingRows,
}: CommissionTierMatrixProps) {
  const { formatPrice, formatSize, currency } = usePreferences();
  const [liveRows, setLiveRows] = useState<PricingRow[]>(() =>
    pricingRows ? [...pricingRows] : []
  );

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
        // Fallback to curated base tier figures when pricing endpoint is offline
      });
    return () => {
      cancelled = true;
    };
  }, [pricingRows]);

  return (
    <section
      id={id}
      aria-labelledby="commission-tier-heading"
      className="light bg-surface-canvas text-ink-primary border-b border-hairline overflow-x-clip py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="max-w-2xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-3 mb-3">
            <span aria-hidden="true" className="w-6 h-px bg-accent-signature" />
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-signature-text">
              {eyebrow}
            </span>
          </div>
          <h2
            id="commission-tier-heading"
            className="font-serif font-normal text-[clamp(1.9rem,3.5vw,3.15rem)] leading-[1.1] tracking-[-0.025em] text-ink-primary pb-0.5 [text-wrap:balance]"
          >
            {heading}
          </h2>
          <p className="font-sans text-sm sm:text-base text-ink-secondary leading-relaxed mt-3">
            {subheading}
          </p>
        </div>

        {/* 3-Column Hairline Tier Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {tiers.map((pkg) => {
            const tierPriceInr = resolveTierPackagePrice(pkg, liveRows);
            const configuratorHref = buildPricingHrefFromSpec({
              tier: pkg.tier,
              collection: pkg.collection,
              finish: pkg.finish,
              size: pkg.size,
              sheets: pkg.sheets,
            });

            const specRows = [
              { label: "Format Size", value: formatSize(pkg.size) },
              { label: "Spread Count", value: pkg.spreadSpec },
              { label: "Archival Stock", value: pkg.paperGsmSpec },
              { label: "Presentation", value: pkg.clamshellSpec },
              { label: "Studio OS Proofing", value: `${pkg.revisionRounds} Revision Rounds` },
            ];

            return (
              <article
                key={pkg.id}
                data-featured={pkg.featured ? "true" : undefined}
                className={`rounded-[4px] border bg-surface-elevated p-6 sm:p-8 flex flex-col justify-between shadow-plate ${
                  pkg.featured
                    ? "border-hairline-strong border-t-2 border-t-accent-signature"
                    : "border-hairline-strong"
                }`}
              >
                <div>
                  {/* Top Badge / Tier Header */}
                  <div className="flex items-center justify-between gap-3 min-h-[26px] mb-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                      {pkg.tier} tier
                    </span>
                    {pkg.badgeLabel && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[2px] bg-accent-signature text-ink-on-accent border border-accent-signature-active/40 font-mono text-[10px] uppercase tracking-[0.16em] font-semibold">
                        {pkg.badgeLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif font-normal text-2xl sm:text-3xl text-ink-primary pb-0.5">
                    {pkg.name}
                  </h3>
                  <p className="font-sans text-sm text-ink-secondary leading-relaxed mt-2 min-h-[2.75rem]">
                    {pkg.subtitle}
                  </p>

                  {/* Centered Tabular-Nums Display Pricing */}
                  <div className="my-6 py-5 border-y border-hairline text-center">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-1.5">
                      Starting Commission ({currency})
                    </span>
                    <div className="font-serif font-normal text-4xl sm:text-[2.65rem] leading-none text-ink-primary tabular-nums pb-0.5">
                      {formatPrice(tierPriceInr)}
                    </div>
                  </div>

                  {/* Aligned Horizontal Spec Rows */}
                  <dl className="divide-y divide-hairline">
                    {specRows.map((row) => (
                      <div
                        key={`${pkg.id}-${row.label}`}
                        className="py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <dt className="inline-flex items-center gap-2 text-ink-muted shrink-0">
                          <Check className="w-3.5 h-3.5 text-accent-signature-text shrink-0" aria-hidden="true" />
                          <span>{row.label}</span>
                        </dt>
                        <dd className="font-sans font-medium text-ink-primary text-right tabular-nums">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Bottom-Aligned Pricing Configurator CTA */}
                <div className="pt-7 mt-6 border-t border-hairline">
                  <Link
                    href={configuratorHref}
                    className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[2px] font-sans text-xs uppercase tracking-[0.15em] font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                      pkg.featured
                        ? "bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40"
                        : "bg-surface-gallery hover:bg-surface-hover text-ink-primary border border-hairline-strong hover:border-accent-signature"
                    }`}
                  >
                    <span>Configure {pkg.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

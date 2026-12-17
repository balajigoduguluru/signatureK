"use client";

import React, { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getPricing, type PricingRow } from "@/lib/api/pricing";
import { FeatureErrorBoundary } from "@/components/FeatureErrorBoundary";
import { usePreferences } from "@/components/PreferencesProvider";
import { PreferenceControls } from "@/components/PreferenceControls";
import { PriceCalculatorWidget } from "@/components/PriceCalculatorWidget";

function PricingCalculatorFromParams({ rows }: { rows: PricingRow[] }) {
  const searchParams = useSearchParams();
  const initialTier = searchParams.get("tier") ?? undefined;
  const initialCollection = searchParams.get("collection") ?? undefined;
  const initialFinish = searchParams.get("finish") ?? undefined;
  const initialSize = searchParams.get("size") ?? undefined;
  const sheetsParam = searchParams.get("sheets");
  const parsedSheets = sheetsParam ? Number(sheetsParam) : NaN;
  const initialSheets = Number.isFinite(parsedSheets) && parsedSheets > 0 ? parsedSheets : undefined;

  return (
    <PriceCalculatorWidget
      rows={rows}
      initialTier={initialTier}
      initialCollection={initialCollection}
      initialFinish={initialFinish}
      initialSize={initialSize}
      initialSheets={initialSheets}
    />
  );
}

export default function PricingPage() {
  const { t } = usePreferences();
  const [rows, setRows] = useState<PricingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getPricing();
        setRows(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load pricing catalogue.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-canvas w-full flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 animate-spin motion-reduce:animate-none text-accent-signature" />
        <p className="font-sans text-sm text-ink-muted">{t.pricing.loadingCatalogue}</p>
      </div>
    );
  }

  if (error || rows.length === 0) {
    return (
      <div className="min-h-screen bg-surface-canvas w-full flex items-center justify-center pt-32 pb-40 px-6">
        <div className="text-center max-w-lg">
          <h1 className="font-serif text-4xl text-ink-primary mb-6">{t.pricing.heading}</h1>
          <p className="font-sans text-ink-muted text-base leading-relaxed">
            {error ?? t.pricing.updatingCatalogue}
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center min-h-[44px] mt-8 bg-surface-elevated border border-hairline text-ink-primary px-8 py-3 rounded-[2px] font-sans text-sm font-medium hover:border-accent-signature transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            {t.pricing.requestQuote}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-canvas w-full pt-28 pb-40 px-4 sm:px-6 md:px-10">
      <div className="max-w-[1360px] mx-auto">
        {/* Header & Atelier Controls */}
        <header className="mb-14 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block text-accent-signature-text font-sans tracking-[0.25em] text-[0.7rem] sm:text-xs font-semibold uppercase mb-4">
              {t.pricing.eyebrow}
            </span>
          </motion.div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif text-ink-primary leading-[1.1] tracking-tight mb-6 pb-0.5">
            <FadeInText text={t.pricing.titleLine1} />
            <FadeInText text={t.pricing.titleLine2} />
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="font-sans text-ink-muted text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-light mb-8"
          >
            {t.pricing.subtitle}
          </motion.p>

          <div className="flex justify-center">
            <PreferenceControls />
          </div>
        </header>

        {/* GUIDED 2-COLUMN STUDIO CONFIGURATOR */}
        <FeatureErrorBoundary featureName="Pricing Calculator">
          <Suspense fallback={<PriceCalculatorWidget rows={rows} />}>
            <PricingCalculatorFromParams rows={rows} />
          </Suspense>
        </FeatureErrorBoundary>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import { ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import {
  getPricing,
  getTiers,
  getCollections,
  getFinishes,
  getSizes,
  getRate,
  type PricingRow,
} from "@/lib/api/pricing";
import { formatINR } from "@/lib/utils/currency";

function titleCase(value: string): string {
  return value
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export default function PricingPage() {
  const [rows, setRows] = useState<PricingRow[]>([]);
  const [tier, setTier] = useState("");
  const [collection, setCollection] = useState("");
  const [finish, setFinish] = useState("");
  const [size, setSize] = useState("");
  const [sheetCount, setSheetCount] = useState(30);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getPricing();
        setRows(data);

        const tiers = getTiers(data);
        const nextTier = tiers[0] ?? "";
        const collections = getCollections(data, nextTier);
        const nextCollection = collections[0] ?? "";
        const finishes = getFinishes(data, nextTier, nextCollection);
        const nextFinish = finishes[0] ?? "";
        const sizes = getSizes(data, nextTier, nextCollection, nextFinish);

        setTier(nextTier);
        setCollection(nextCollection);
        setFinish(nextFinish);
        setSize(sizes[0] ?? "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load pricing data.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleTierChange = (nextTier: string) => {
    const collections = getCollections(rows, nextTier);
    const nextCollection = collections[0] ?? "";
    const finishes = getFinishes(rows, nextTier, nextCollection);
    const nextFinish = finishes[0] ?? "";
    const sizes = getSizes(rows, nextTier, nextCollection, nextFinish);

    setTier(nextTier);
    setCollection(nextCollection);
    setFinish(nextFinish);
    setSize(sizes[0] ?? "");
  };

  const handleCollectionChange = (nextCollection: string) => {
    const finishes = getFinishes(rows, tier, nextCollection);
    const nextFinish = finishes[0] ?? "";
    const sizes = getSizes(rows, tier, nextCollection, nextFinish);

    setCollection(nextCollection);
    setFinish(nextFinish);
    setSize(sizes[0] ?? "");
  };

  const handleFinishChange = (nextFinish: string) => {
    const sizes = getSizes(rows, tier, collection, nextFinish);
    setFinish(nextFinish);
    setSize(sizes[0] ?? "");
  };

  const tiers = getTiers(rows);
  const collections = getCollections(rows, tier);
  const finishes = getFinishes(rows, tier, collection);
  const sizes = getSizes(rows, tier, collection, finish);

  const rate = getRate(rows, tier, collection, finish, size);
  const estimatedTotal = rate !== null ? rate * sheetCount : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-brandBg w-full flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-brandGold" />
      </div>
    );
  }

  if (error || rows.length === 0) {
    return (
      <div className="min-h-screen bg-brandBg w-full flex items-center justify-center pt-32 pb-40 px-6">
        <div className="text-center max-w-lg">
          <h1 className="font-serif text-4xl text-brandDark mb-6">Pricing</h1>
          <p className="font-sans text-brandMuted text-base leading-relaxed">
            {error ?? "We are updating our pricing catalogue. Please check back shortly or request an official quote."}
          </p>
          <Link href="/contact" className="inline-block mt-8 bg-brandDark text-brandSurface px-8 py-3 rounded-full font-sans text-sm font-medium hover:bg-brandGold transition-colors">
            Request Official Quote
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brandBg w-full selection:bg-brandGold selection:text-white pt-32 pb-40 px-6">
      <div className="max-w-6xl mx-auto">

        <header className="mb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <span className="inline-block text-brandGold font-sans tracking-[0.3em] text-[0.65rem] sm:text-xs font-semibold uppercase mb-6">
              Investment
            </span>
          </motion.div>
          <h1 className="text-5xl md:text-7xl font-serif text-brandDark leading-[1.1] tracking-tight mb-8">
            <FadeInText text="Transparent" />
            <FadeInText text="Pricing." />
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="font-sans text-brandMuted text-lg leading-relaxed max-w-2xl mx-auto font-light"
          >
            Configure your masterpiece. Select your dimensions, materials, and fine details to estimate the investment for your custom heirloom album.
          </motion.p>
        </header>

        {/* PRICING CALCULATOR */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="bg-brandSurface border border-brandBorder rounded-3xl p-8 md:p-16 shadow-2xl flex flex-col lg:flex-row gap-16 items-center max-w-5xl mx-auto"
        >
          {/* Controls */}
          <div className="w-full lg:w-1/2">

            <div className="mb-10">
              <label className="block font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted mb-4">Format Size</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {sizes.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSize(sz)}
                    className={`py-3 px-2 font-sans text-[0.65rem] sm:text-xs font-bold tracking-wider uppercase transition-all border ${
                      size === sz ? "bg-brandDark text-brandSurface border-brandDark" : "bg-transparent text-brandMuted border-brandBorder hover:border-brandDark"
                    }`}
                  >
                    {titleCase(sz)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-10">
              <label className="block font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted mb-4">Album Design Tier</label>
              <div className="relative">
                <select
                  value={tier}
                  onChange={(e) => handleTierChange(e.target.value)}
                  className="w-full appearance-none bg-transparent border border-brandBorder px-4 py-3 font-sans text-sm text-brandDark focus:outline-none focus:border-brandDark transition-colors"
                >
                  {tiers.map((t) => (
                    <option key={t} value={t} className="bg-brandSurface text-brandDark">
                      {titleCase(t)}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-brandDark">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
            </div>

            <div className="mb-10">
              <label className="block font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted mb-4">Collection</label>
              <div className="relative">
                <select
                  value={collection}
                  onChange={(e) => handleCollectionChange(e.target.value)}
                  className="w-full appearance-none bg-transparent border border-brandBorder px-4 py-3 font-sans text-sm text-brandDark focus:outline-none focus:border-brandDark transition-colors"
                >
                  {collections.map((c) => (
                    <option key={c} value={c} className="bg-brandSurface text-brandDark">
                      {titleCase(c)}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-brandDark">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
            </div>

            <div className="mb-10">
              <label className="block font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted mb-4">Finish / Material</label>
              <div className="relative">
                <select
                  value={finish}
                  onChange={(e) => handleFinishChange(e.target.value)}
                  className="w-full appearance-none bg-transparent border border-brandBorder px-4 py-3 font-sans text-sm text-brandDark focus:outline-none focus:border-brandDark transition-colors"
                >
                  {finishes.map((f) => {
                    const finishRate = getRate(rows, tier, collection, f, size);
                    return (
                      <option key={f} value={f} className="bg-brandSurface text-brandDark">
                        {titleCase(f)} {finishRate !== null ? `(${formatINR(finishRate)}/sht)` : ""}
                      </option>
                    );
                  })}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-brandDark">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <label className="block font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted">Spreads (Sheets)</label>
                <span className="font-serif text-xl text-brandDark">{sheetCount}</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={sheetCount}
                onChange={(e) => setSheetCount(parseInt(e.target.value))}
                className="w-full accent-brandDark"
              />
            </div>
          </div>

          {/* Result */}
          <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 bg-brandBg/50 border border-brandBorder/50 rounded-2xl h-full min-h-[300px]">
            <span className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandMuted mb-6">Estimated Investment</span>
            <div className="h-20 overflow-hidden flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {estimatedTotal !== null ? (
                  <motion.div
                    key={estimatedTotal}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="font-serif text-6xl text-brandDark leading-none"
                  >
                    {formatINR(estimatedTotal)}
                  </motion.div>
                ) : (
                  <motion.p
                    key="unavailable"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="font-sans text-sm text-brandMuted leading-snug text-center"
                  >
                    Rate unavailable for this combination. Please request an official quote.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <p className="font-sans text-xs text-brandMuted mt-6 text-center max-w-xs">
              *Taxes and shipping calculated at checkout. Bulk order discounts available for studio partners.
            </p>
            {estimatedTotal !== null && (
              <Link
                href={`/upload?tier=${encodeURIComponent(tier)}&collection=${encodeURIComponent(collection)}&finish=${encodeURIComponent(finish)}&size=${encodeURIComponent(size)}&sheets=${sheetCount}`}
                className="mt-8 inline-block bg-brandDark text-brandSurface px-8 py-3 rounded-full font-sans text-sm font-medium hover:bg-brandGold transition-colors"
              >
                Request Official Quote
              </Link>
            )}
          </div>

        </motion.div>
      </div>
    </div>
  );
}

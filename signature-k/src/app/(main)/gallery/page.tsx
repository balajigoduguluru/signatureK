"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { getPortfolioItems, type PortfolioItem } from "@/lib/api/portfolio";

export default function GalleryPage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getPortfolioItems()
      .then((data) => {
        if (active) setItems(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load gallery.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featured = items.filter((item) => item.is_featured);
  const gallery = featured.length > 0 ? featured : items;

  const move = useCallback((dir: 1 | -1) => {
    setActiveIndex((current) => {
      if (current === null || gallery.length === 0) return current;
      return (current + dir + gallery.length) % gallery.length;
    });
  }, [gallery.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, move]);

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">The Gallery</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">A Curated Collection</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Click any piece to view it fullscreen.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
          </div>
        ) : error ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
            <p className="font-sans text-brandMuted mb-4">{error}</p>
          </div>
        ) : gallery.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-sans text-brandMuted">The gallery is being curated. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {gallery.map((item, i) => (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(i)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
                className="relative aspect-square rounded-2xl overflow-hidden bg-brandSurface border border-brandBorder group cursor-pointer"
                aria-label={`View ${item.title}`}
              >
                <Image
                  src={item.image_url}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brandDark/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-5">
                  <div className="text-left">
                    <span className="text-brandGold font-sans text-[0.6rem] tracking-widest uppercase mb-1 block">{item.category}</span>
                    <h3 className="text-brandSurface font-serif text-lg">{item.title}</h3>
                  </div>
                </div>
                <div className="absolute top-3 right-3 bg-black/30 backdrop-blur-md p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ZoomIn className="w-4 h-4 text-white" />
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {activeIndex !== null && gallery[activeIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center"
            onClick={() => setActiveIndex(null)}
          >
            <button
              className="absolute top-6 right-6 text-white/70 hover:text-white p-2 cursor-pointer"
              onClick={() => setActiveIndex(null)}
              aria-label="Close"
            >
              <X className="w-7 h-7" />
            </button>

            <button
              className="absolute left-4 md:left-8 text-white/70 hover:text-brandGold p-2 cursor-pointer"
              onClick={(e) => { e.stopPropagation(); move(-1); }}
              aria-label="Previous"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>

            <div className="relative w-full max-w-5xl aspect-[4/3] mx-4" onClick={(e) => e.stopPropagation()}>
              <Image
                src={gallery[activeIndex].image_url}
                alt={gallery[activeIndex].title}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <button
              className="absolute right-4 md:right-8 text-white/70 hover:text-brandGold p-2 cursor-pointer"
              onClick={(e) => { e.stopPropagation(); move(1); }}
              aria-label="Next"
            >
              <ChevronRight className="w-8 h-8" />
            </button>

            <div className="absolute bottom-8 inset-x-0 text-center px-6">
              <span className="text-brandGold font-sans text-[0.65rem] tracking-widest uppercase block mb-1">{gallery[activeIndex].category}</span>
              <h3 className="text-white font-serif text-2xl">{gallery[activeIndex].title}</h3>
              <p className="text-white/60 font-sans text-sm mt-2">{activeIndex + 1} / {gallery.length}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
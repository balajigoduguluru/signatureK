"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, ZoomIn, Search } from "lucide-react";
import { getPortfolioItems, type PortfolioItem } from "@/lib/api/portfolio";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { FeatureErrorBoundary } from "@/components/FeatureErrorBoundary";
import { SkeletonCardGrid } from "@/components/Skeleton";

interface GalleryFilters {
  search: string;
  category: string;
  featured: "all" | "featured" | "standard";
  sort: "curated" | "title-asc" | "title-desc";
}

const DEFAULT_FILTERS: GalleryFilters = {
  search: "",
  category: "All",
  featured: "all",
  sort: "curated",
};

export default function GalleryPage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const [filters, setFilters] = useState<GalleryFilters>(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<GalleryFilters>(
    "sk-gallery-presets"
  );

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

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category))),
    [items]
  );

  const gallery = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query);
      const matchesCategory = filters.category === "All" || item.category === filters.category;
      const matchesFeatured =
        filters.featured === "all" ||
        (filters.featured === "featured" ? item.is_featured : !item.is_featured);
      return matchesSearch && matchesCategory && matchesFeatured;
    });

    if (filters.sort === "title-asc") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (filters.sort === "title-desc") {
      return [...list].sort((a, b) => b.title.localeCompare(a.title));
    }
    return list;
  }, [items, debouncedSearch, filters.category, filters.featured, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "All" ||
    filters.featured !== "all" ||
    filters.sort !== "curated";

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
        <div className="text-center mb-10">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">The Gallery</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">A Curated Collection</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Click any piece to view it fullscreen.
          </p>
        </div>

        {/* Multi-faceted Filter & Saved Presets Bar */}
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 mb-10 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-1/3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brandMuted" />
              <input
                type="text"
                aria-label="Search curated gallery"
                placeholder="Search gallery by title or theme..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="w-full bg-brandBg border border-brandBorder rounded-xl pl-10 pr-9 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, search: "" }))}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brandMuted hover:text-brandDark cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap w-full md:w-auto gap-3">
              <select
                aria-label="Filter gallery by category"
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
              >
                <option value="All">Category: All</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                aria-label="Filter gallery by collection highlight"
                value={filters.featured}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    featured: e.target.value as GalleryFilters["featured"],
                  }))
                }
                className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
              >
                <option value="all">Highlight: All</option>
                <option value="featured">Featured Only</option>
                <option value="standard">Standard Only</option>
              </select>

              <select
                aria-label="Sort gallery items"
                value={filters.sort}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sort: e.target.value as GalleryFilters["sort"],
                  }))
                }
                className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
              >
                <option value="curated">Sort: Curated</option>
                <option value="title-asc">Title: A → Z</option>
                <option value="title-desc">Title: Z → A</option>
              </select>
            </div>
          </div>

          <FilterPresetsBar
            presets={presets}
            onSavePreset={(name) => savePreset(name, filters)}
            onApplyPreset={(saved) => setFilters(saved)}
            onDeletePreset={deletePreset}
            onClearAll={() => setFilters(DEFAULT_FILTERS)}
            hasActiveFilters={hasActiveFilters}
            tone="dark"
          />
        </div>

        <FeatureErrorBoundary featureName="Gallery Grid">
          {loading ? (
            <SkeletonCardGrid count={8} />
          ) : error ? (
            <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
              <p className="font-sans text-brandMuted mb-4">{error}</p>
            </div>
          ) : gallery.length === 0 ? (
            <div className="text-center py-24 border border-dashed border-brandBorder rounded-2xl">
              <p className="font-sans text-brandMuted mb-4">
                {items.length === 0
                  ? "The gallery is being curated. Check back soon."
                  : "No gallery pieces match your active filters."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="text-brandGold font-sans text-sm font-semibold hover:underline cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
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
        </FeatureErrorBoundary>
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
"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Share2, ZoomIn, Info, SlidersHorizontal, Image as ImageIcon, Check } from "lucide-react";
import Flipbook from "@/components/Flipbook";
import { FeatureErrorBoundary } from "@/components/FeatureErrorBoundary";
import { SkeletonCardGrid } from "@/components/Skeleton";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import { getPortfolioItems, type PortfolioItem } from "@/lib/api/portfolio";

// Deterministic aspect ratio derived from the item id so the masonry grid keeps
// its varied editorial rhythm without relying on mock data.
const ASPECTS = ["aspect-[3/4]", "aspect-[4/3]", "aspect-square"];

function deriveAspect(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return ASPECTS[Math.abs(hash) % ASPECTS.length];
}

// --- BEFORE / AFTER COMPONENT ---

function BeforeAfterSlider() {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement> | PointerEvent) => {
      if (!isDragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      setPosition((x / rect.width) * 100);
    },
    [isDragging]
  );

  useEffect(() => {
    const handleUp = () => setIsDragging(false);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointermove", handlePointerMove as EventListener);
    return () => {
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointermove", handlePointerMove as EventListener);
    };
  }, [handlePointerMove]);

  return (
    <div className="bg-brandSurface p-6 md:p-10 rounded-3xl border border-brandBorder shadow-xl shadow-brandDark/5 mb-24">
      <div className="text-center mb-8">
        <h2 className="font-serif text-3xl text-brandDark mb-3">The Art of Retouching</h2>
        <p className="font-sans text-brandMuted text-sm max-w-lg mx-auto">
          Drag the slider to experience our subtle, non-destructive retouching process that preserves authentic textures while elevating the aesthetic.
        </p>
      </div>

      <div
        ref={containerRef}
        className="relative w-full aspect-[16/9] max-w-5xl mx-auto rounded-xl overflow-hidden cursor-ew-resize group select-none"
        onPointerDown={() => setIsDragging(true)}
      >
        {/* 'After' Image (Bottom) */}
        <Image
          src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=1200&auto=format&fit=crop"
          alt="Retouched After"
          fill
          className="object-cover"
        />

        {/* 'Before' Image (Top with clip-path) */}
        <div
          className="absolute inset-0 z-10"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <Image
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=1200&auto=format&fit=crop&sat=-50&con=-20"
            alt="Raw Before"
            fill
            className="object-cover grayscale-[40%] contrast-[80%]"
          />
        </div>

        {/* Labels */}
        <div className="absolute top-4 left-4 z-20 bg-brandDark/80 backdrop-blur px-3 py-1 rounded text-[0.65rem] font-sans font-bold text-white uppercase tracking-widest">
          Raw File
        </div>
        <div className="absolute top-4 right-4 z-0 bg-brandGold/90 backdrop-blur px-3 py-1 rounded text-[0.65rem] font-sans font-bold text-brandDark uppercase tracking-widest">
          Retouched
        </div>

        {/* Drag Handle */}
        <div
          className="absolute top-0 bottom-0 z-30 w-1 bg-white cursor-ew-resize shadow-[0_0_10px_rgba(0,0,0,0.3)]"
          style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center border border-brandBorder transition-transform group-hover:scale-110">
            <SlidersHorizontal className="w-4 h-4 text-brandDark" />
          </div>
        </div>
      </div>
    </div>
  );
}

// --- MAIN PAGE COMPONENT ---

interface PortfolioFilters {
  search: string;
  category: string;
  featured: string;
  sort: "curated" | "title-asc" | "title-desc";
}

const DEFAULT_FILTERS: PortfolioFilters = {
  search: "",
  category: "All",
  featured: "All",
  sort: "curated",
};

export default function PortfolioPage() {
  const [filters, setFilters] = useState<PortfolioFilters>(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<PortfolioFilters>(
    "sk-portfolio-presets"
  );

  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lightboxImg, setLightboxImg] = useState<PortfolioItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const items = await getPortfolioItems();
        if (!cancelled) setPortfolioItems(items);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load the gallery.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(portfolioItems.map((i) => i.category))),
    [portfolioItems]
  );

  // Filter & sort logic using 300ms debounced search
  const filteredData = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = portfolioItems.filter((item) => {
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query);
      const matchesCategory = filters.category === "All" || item.category === filters.category;
      const matchesFeatured =
        filters.featured === "All" ||
        (filters.featured === "Featured" ? item.is_featured : !item.is_featured);
      return matchesSearch && matchesCategory && matchesFeatured;
    });

    if (filters.sort === "title-asc") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (filters.sort === "title-desc") {
      return [...list].sort((a, b) => b.title.localeCompare(a.title));
    }
    return list;
  }, [portfolioItems, debouncedSearch, filters.category, filters.featured, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "All" ||
    filters.featured !== "All" ||
    filters.sort !== "curated";

  const handleShare = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/portfolio?id=${id}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const flipbookImages = portfolioItems.slice(0, 6).map((item) => item.image_url);

  return (
    <div className="min-h-screen bg-brandBg w-full pt-12 pb-32">

      {/* HEADER & FILTERS */}
      <div className="max-w-7xl mx-auto px-6 mb-16">
        <h1 className="font-serif text-5xl md:text-6xl text-brandDark text-center mb-6">The Gallery</h1>
        <p className="font-sans text-brandMuted text-center max-w-xl mx-auto mb-16">
          Explore our extensive archive of handcrafted heirloom albums, designed and printed for the world&apos;s most discerning photographers.
        </p>

        {/* INTERACTIVE 3D ALBUM */}
        <FeatureErrorBoundary featureName="3D Flipbook">
          <div className="mb-24">
            <div className="text-center mb-4">
              <h2 className="font-serif text-3xl text-brandDark mb-2">Interactive Experience</h2>
              <p className="font-sans text-brandMuted text-sm">Click and drag the corners to flip through a premium sample layout.</p>
            </div>
            <div className="hidden md:block">
              {flipbookImages.length > 0 ? (
                <Flipbook
                  width={500}
                  height={350}
                  images={flipbookImages}
                />
              ) : (
                <div className="w-full aspect-[10/7] max-w-3xl mx-auto flex items-center justify-center bg-brandSurface border border-brandBorder rounded-2xl">
                  <p className="font-sans text-brandMuted text-sm">Loading sample layout…</p>
                </div>
              )}
            </div>
            <div className="md:hidden text-center p-8 bg-brandSurface rounded-2xl border border-brandBorder">
              <p className="font-sans text-brandMuted text-sm">Please view on a larger screen to experience the interactive 3D album flipbook.</p>
            </div>
          </div>
        </FeatureErrorBoundary>

        {/* Filter Bar */}
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 flex flex-col gap-3 shadow-sm sticky top-[90px] z-30">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-1/3">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brandMuted" />
              <input
                type="text"
                aria-label="Search albums"
                placeholder="Search albums..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="w-full bg-brandBg border border-brandBorder rounded-xl pl-11 pr-9 py-2.5 font-sans text-sm outline-none focus:border-brandGold transition-colors"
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
                aria-label="Filter by category"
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
                aria-label="Filter by featured status"
                value={filters.featured}
                onChange={(e) => setFilters((prev) => ({ ...prev, featured: e.target.value }))}
                className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
              >
                <option value="All">Projects: All</option>
                <option value="Featured">Featured</option>
                <option value="Standard">Standard</option>
              </select>

              <select
                aria-label="Sort portfolio projects"
                value={filters.sort}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sort: e.target.value as PortfolioFilters["sort"],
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
      </div>

      {/* BEFORE / AFTER SECTION */}
      <div className="max-w-7xl mx-auto px-6">
        <BeforeAfterSlider />
      </div>

      {/* MASONRY GALLERY GRID */}
      <div className="max-w-7xl mx-auto px-6">
        <FeatureErrorBoundary featureName="Gallery Grid">
          {loading ? (
            <SkeletonCardGrid count={6} />
          ) : error ? (
            <div className="text-center py-32 border border-dashed border-brandBorder rounded-3xl">
              <ImageIcon className="w-12 h-12 text-brandMuted/50 mx-auto mb-4" />
              <h3 className="font-serif text-2xl text-brandDark mb-2">Unable to load the gallery</h3>
              <p className="font-sans text-brandMuted text-sm">{error}</p>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="text-center py-32 border border-dashed border-brandBorder rounded-3xl">
              <ImageIcon className="w-12 h-12 text-brandMuted/50 mx-auto mb-4" />
              <h3 className="font-serif text-2xl text-brandDark mb-2">No projects found</h3>
              <p className="font-sans text-brandMuted text-sm">Try adjusting your filters to see more results.</p>
              <button onClick={() => setFilters(DEFAULT_FILTERS)} className="mt-6 text-brandGold font-sans text-sm font-semibold hover:underline cursor-pointer">Clear Filters</button>
            </div>
          ) : (
            <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            <AnimatePresence>
              {filteredData.map((item) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View monograph plate: ${item.title}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setLightboxImg(item);
                    }
                  }}
                  className={`relative w-full rounded-[4px] bg-brandSurface border border-brandBorder group cursor-pointer break-inside-avoid focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${deriveAspect(item.id)}`}
                  onClick={() => setLightboxImg(item)}
                >
                  <div className="absolute inset-0 rounded-[4px] overflow-hidden">
                    <Image
                      src={item.image_url}
                      alt={item.title}
                      fill
                      className="object-cover transition-transform duration-700 motion-reduce:transform-none motion-reduce:transition-none group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brandDark/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                      <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-300 motion-reduce:transform-none">
                        <span className="text-brandGold font-sans text-[0.65rem] tracking-widest uppercase mb-2 block">{item.category}</span>
                        <h3 className="text-brandSurface font-serif text-2xl mb-3 pb-0.5">{item.title}</h3>
                        <div className="flex flex-wrap gap-2">
                          {item.is_featured && (
                            <span className="bg-brandGold/90 backdrop-blur-md px-2 py-0.5 rounded-[2px] text-brandDark font-sans text-xs font-semibold">Featured</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md p-2 rounded-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-brandGold">
                      <ZoomIn className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        </FeatureErrorBoundary>
      </div>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brandDark/95 backdrop-blur-xl p-4 md:p-12"
          >
            {/* Close Button */}
            <button
              onClick={() => setLightboxImg(null)}
              className="absolute top-6 right-6 z-50 bg-white/10 hover:bg-white/20 transition-colors p-3 rounded-full backdrop-blur-md"
            >
              <X className="w-6 h-6 text-white" />
            </button>

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-6xl max-h-[90vh] flex flex-col lg:flex-row bg-brandSurface rounded-2xl overflow-hidden shadow-2xl shadow-black/50"
            >
              {/* Image Section */}
              <div className="relative flex-1 bg-black min-h-[40vh] lg:min-h-0">
                <Image
                  src={lightboxImg.image_url}
                  alt={lightboxImg.title}
                  fill
                  className="object-contain"
                />
              </div>

              {/* Sidebar Info */}
              <div className="w-full lg:w-96 p-8 lg:p-12 flex flex-col bg-brandSurface overflow-y-auto">
                <span className="text-brandGold font-sans text-xs font-bold tracking-widest uppercase mb-4 block">Project Details</span>
                <h2 className="font-serif text-4xl text-brandDark mb-6 leading-tight">{lightboxImg.title}</h2>

                <p className="font-sans text-brandMuted text-sm leading-relaxed mb-10">
                  {lightboxImg.description?.trim()
                    ? lightboxImg.description
                    : `A stunning ${lightboxImg.category.toLowerCase()} editorial layout crafted to preserve every detail of your most precious memories.`}
                </p>

                <div className="space-y-4 mb-12 flex-grow">
                  <div className="flex items-center justify-between border-b border-brandBorder pb-4">
                    <span className="font-sans text-xs uppercase tracking-wider text-brandMuted flex items-center gap-2"><Info className="w-4 h-4"/> Category</span>
                    <span className="font-sans text-sm font-medium text-brandDark">{lightboxImg.category}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-brandBorder pb-4">
                    <span className="font-sans text-xs uppercase tracking-wider text-brandMuted flex items-center gap-2"><Info className="w-4 h-4"/> Project</span>
                    <span className="font-sans text-sm font-medium text-brandDark">{lightboxImg.is_featured ? "Featured" : "Standard"}</span>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Link href="/contact" className="flex-1 bg-brandDark text-brandSurface hover:bg-brandGold transition-colors text-center py-3.5 rounded-xl font-sans text-sm font-medium">
                    Order Similar
                  </Link>
                  <button
                    onClick={() => handleShare(lightboxImg.id)}
                    aria-label={copiedLink ? "Link copied" : "Copy project link"}
                    className="w-12 h-12 flex items-center justify-center border border-brandBorder rounded-xl hover:border-brandGold transition-colors text-brandDark hover:text-brandGold cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-brandGold" /> : <Share2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

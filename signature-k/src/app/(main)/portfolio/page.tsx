"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Share2, ZoomIn, Info, SlidersHorizontal, Image as ImageIcon, Loader2 } from "lucide-react";
import Flipbook from "@/components/Flipbook";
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

export default function PortfolioPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [featured, setFeatured] = useState("All");

  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lightboxImg, setLightboxImg] = useState<PortfolioItem | null>(null);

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

  const categories = Array.from(new Set(portfolioItems.map((i) => i.category)));

  // Filter Logic
  const filteredData = portfolioItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || item.category === category;
    const matchesFeatured =
      featured === "All" ||
      (featured === "Featured" ? item.is_featured : !item.is_featured);
    return matchesSearch && matchesCategory && matchesFeatured;
  });

  const handleShare = (id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/portfolio?id=${id}`);
    alert("Project link copied to clipboard!");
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

        {/* Filter Bar */}
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm sticky top-[90px] z-30">

          <div className="relative w-full md:w-1/3">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brandMuted" />
            <input
              type="text"
              placeholder="Search albums..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-brandBg border border-brandBorder rounded-xl pl-11 pr-4 py-2.5 font-sans text-sm outline-none focus:border-brandGold transition-colors"
            />
          </div>

          <div className="flex flex-wrap w-full md:w-auto gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
            >
              <option value="All">Category</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={featured}
              onChange={(e) => setFeatured(e.target.value)}
              className="bg-brandBg border border-brandBorder rounded-xl px-4 py-2.5 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors cursor-pointer"
            >
              <option value="All">All Projects</option>
              <option value="Featured">Featured</option>
              <option value="Standard">Standard</option>
            </select>
          </div>

        </div>
      </div>

      {/* BEFORE / AFTER SECTION */}
      <div className="max-w-7xl mx-auto px-6">
        <BeforeAfterSlider />
      </div>

      {/* MASONRY GALLERY GRID */}
      <div className="max-w-7xl mx-auto px-6">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="w-10 h-10 animate-spin text-brandGold" />
          </div>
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
            <button onClick={() => { setSearch(""); setCategory("All"); setFeatured("All"); }} className="mt-6 text-brandGold font-sans text-sm font-semibold hover:underline">Clear Filters</button>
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
                  className={`relative w-full rounded-2xl overflow-hidden bg-brandSurface border border-brandBorder group cursor-pointer break-inside-avoid ${deriveAspect(item.id)}`}
                  onClick={() => setLightboxImg(item)}
                >
                  <Image
                    src={item.image_url}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brandDark/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                    <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                      <span className="text-brandGold font-sans text-[0.65rem] tracking-widest uppercase mb-2 block">{item.category}</span>
                      <h3 className="text-brandSurface font-serif text-2xl mb-3">{item.title}</h3>
                      <div className="flex flex-wrap gap-2">
                        {item.is_featured && (
                          <span className="bg-brandGold/90 backdrop-blur-md px-2 py-1 rounded text-brandDark font-sans text-xs font-semibold">Featured</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="absolute top-4 right-4 bg-black/30 backdrop-blur-md p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-brandGold">
                    <ZoomIn className="w-4 h-4 text-white" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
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
                    className="w-12 h-12 flex items-center justify-center border border-brandBorder rounded-xl hover:border-brandGold transition-colors text-brandDark hover:text-brandGold"
                  >
                    <Share2 className="w-4 h-4" />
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

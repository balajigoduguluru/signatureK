"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import HTMLFlipBook from "react-pageflip";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, ZoomIn, ZoomOut } from "lucide-react";

interface PageFlipApi {
  flipNext: () => void;
  flipPrev: () => void;
}

interface FlipBookInstance {
  pageFlip: () => PageFlipApi;
}

interface FlipbookProps {
  images: string[];
  width?: number;
  height?: number;
}

export default function Flipbook({ images, width = 520, height = 370 }: FlipbookProps) {
  const flipBookRef = useRef<FlipBookInstance | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const totalPages = images.length;
  // Calculate spread number: page 0 is front cover, page N-1 is back cover, inner pages form spreads
  const spreadNumber =
    currentPage === 0
      ? "Front Cover"
      : currentPage >= totalPages - 1
      ? "Back Cover"
      : `Spread ${String(Math.ceil(currentPage / 2)).padStart(2, "0")} / ${String(
          Math.floor((totalPages - 2) / 2)
        ).padStart(2, "0")}`;

  const flipNext = useCallback(() => {
    flipBookRef.current?.pageFlip()?.flipNext();
  }, []);

  const flipPrev = useCallback(() => {
    flipBookRef.current?.pageFlip()?.flipPrev();
  }, []);

  // Keyboard navigation: ArrowLeft, ArrowRight, Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        flipNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        flipPrev();
      } else if (e.key === "Escape" && isFullscreen) {
        e.preventDefault();
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flipNext, flipPrev, isFullscreen]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      // Ignore errors if fullscreen is restricted in iframe
    }
  };

  const toggleZoom = () => {
    setZoomLevel((prev) => (prev === 1 ? 1.25 : 1));
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full flex flex-col items-center justify-center p-4 md:p-8 bg-surface-canvas border border-hairline rounded-[4px] transition-all motion-reduce:transition-none ${
        isFullscreen ? "h-screen bg-surface-canvas justify-between py-8" : ""
      }`}
    >
      {/* Top Bar Controls */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-4 px-2 text-xs text-ink-muted">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tracking-widest uppercase text-accent-signature font-medium tabular-nums">
            {spreadNumber}
          </span>
          <span className="text-ink-faint hidden sm:inline">·</span>
          <span className="hidden sm:inline text-ink-faint text-[11px]">800 gsm Archival Cotton Rag</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleZoom}
            aria-label={zoomLevel > 1 ? "Reset zoom" : "Zoom plate"}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-[2px] bg-surface-elevated border border-hairline hover:border-accent-signature/40 text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            {zoomLevel > 1 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
            <span className="text-[11px] hidden sm:inline">{zoomLevel > 1 ? "Reset" : "Zoom"}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Full Screen"}
            className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-[2px] bg-surface-elevated border border-hairline hover:border-accent-signature/40 text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="text-[11px] hidden sm:inline">{isFullscreen ? "Exit" : "Expand"}</span>
          </button>
        </div>
      </div>

      {/* Main Flipbook Stage: outer overflow-visible so arrow focus rings are never clipped */}
      <div className="relative w-full flex items-center justify-center overflow-visible">
        {/* Previous page arrow (zero-pill 2px rectangular plate control, 44px touch target) */}
        <button
          type="button"
          onClick={flipPrev}
          disabled={currentPage === 0}
          aria-label="Previous Spread"
          className="absolute left-2 md:left-6 z-30 min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2.5 rounded-[2px] bg-surface-elevated/90 backdrop-blur-md border border-hairline text-ink-primary hover:text-accent-signature hover:border-accent-signature/40 disabled:opacity-30 disabled:pointer-events-none transition-all motion-reduce:transition-none cursor-pointer shadow-plate focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Next page arrow (zero-pill 2px rectangular plate control, 44px touch target) */}
        <button
          type="button"
          onClick={flipNext}
          disabled={currentPage >= totalPages - 1}
          aria-label="Next Spread"
          className="absolute right-2 md:right-6 z-30 min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2.5 rounded-[2px] bg-surface-elevated/90 backdrop-blur-md border border-hairline text-ink-primary hover:text-accent-signature hover:border-accent-signature/40 disabled:opacity-30 disabled:pointer-events-none transition-all motion-reduce:transition-none cursor-pointer shadow-plate focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Inner Zoom Container */}
        <div
          className="relative w-full flex items-center justify-center overflow-hidden py-4 motion-reduce:transition-none"
          style={{
            transform: `scale(${zoomLevel})`,
            transition: "transform 250ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >

        {/* FlipBook Container */}
        {/* @ts-expect-error - react-pageflip types compatibility */}
        <HTMLFlipBook
          ref={flipBookRef}
          width={width}
          height={height}
          size="stretch"
          minWidth={280}
          maxWidth={800}
          minHeight={360}
          maxHeight={1000}
          maxShadowOpacity={0.6}
          showCover={true}
          mobileScrollSupport={true}
          onFlip={(e: { data: number }) => {
            if (e && typeof e.data === "number") {
              setCurrentPage(e.data);
            }
          }}
          className="album-flipbook shadow-monograph rounded-[2px] overflow-hidden"
          style={{ margin: "0 auto" }}
        >
          {images.map((img, idx) => (
            <div
              key={idx}
              className="page bg-surface-canvas border border-hairline overflow-hidden relative select-none"
            >
              <Image
                src={img}
                alt={`Signature K Monograph Spread Plate ${idx + 1}`}
                fill
                className="object-cover pointer-events-none"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority={idx < 4}
              />

              {/* Realistic spine crease lighting */}
              {idx !== 0 && idx !== images.length - 1 && (
                idx % 2 === 0 ? (
                  <div className="absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-black/55 via-black/20 to-transparent pointer-events-none z-10" />
                ) : (
                  <div className="absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-black/55 via-black/20 to-transparent pointer-events-none z-10" />
                )
              )}

              {/* Fine edge highlight */}
              <div className="absolute inset-0 border border-white/5 pointer-events-none z-10" />

              {/* Spread page numeral */}
              {idx !== 0 && idx !== images.length - 1 && (
                <div
                  className={`absolute bottom-3 ${
                    idx % 2 === 0 ? "left-5" : "right-5"
                  } text-ink-secondary/80 font-mono text-[10px] tracking-widest bg-surface-scrim px-2 py-0.5 rounded-[2px] backdrop-blur-sm z-20 tabular-nums border border-hairline`}
                >
                  {String(idx).padStart(2, "0")}
                </div>
              )}
            </div>
          ))}
        </HTMLFlipBook>
        </div>
      </div>

      {/* Bottom Hint Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary text-[10px]">←</kbd>
          <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary text-[10px]">→</kbd>
          <span>turn spreads</span>
        </span>
        <span className="text-ink-faint">·</span>
        <span className="text-ink-secondary">Click or drag page corners</span>
        <span className="text-ink-faint">·</span>
        <span className="text-accent-signature-text">Continuous Layflat Binding</span>
      </div>
    </div>
  );
}

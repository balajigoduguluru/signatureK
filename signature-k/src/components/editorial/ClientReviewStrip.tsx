"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { DEFAULT_CLIENT_REVIEWS, type ClientReviewItem } from "./closingData";

export interface ClientReviewStripProps {
  id?: string;
  eyebrow?: string;
  heading?: string;
  reviews?: readonly ClientReviewItem[];
  pageSize?: number;
}

export function stepReviewPage(
  currentPage: number,
  direction: "prev" | "next",
  totalPages: number
): number {
  if (totalPages <= 1) return 0;
  const maxPage = totalPages - 1;
  if (direction === "prev") {
    return Math.max(0, currentPage - 1);
  }
  return Math.min(maxPage, currentPage + 1);
}

export function ClientReviewStrip({
  id = "reviews",
  eyebrow = "— COLLECTOR & STUDIO NOTES —",
  heading = "Trusted by discerning studios and families worldwide.",
  reviews = DEFAULT_CLIENT_REVIEWS,
  pageSize = 4,
}: ClientReviewStripProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(reviews.length / safePageSize));
  const [page, setPage] = useState(0);

  const clampedPage = Math.min(page, totalPages - 1);
  const startIndex = clampedPage * safePageSize;
  const visibleDesktopReviews = reviews.slice(startIndex, startIndex + safePageSize);
  const progressPercent = Math.round(((clampedPage + 1) / totalPages) * 100);

  const isAtStart = clampedPage <= 0;
  const isAtEnd = clampedPage >= totalPages - 1;

  return (
    <section
      id={id}
      aria-labelledby="client-review-heading"
      className="dark relative bg-[#09090B] text-[#FAF9F6] border-b border-[rgba(250,249,246,0.10)] overflow-x-clip py-16 sm:py-20 scroll-mt-24"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header + Desktop Prev/Next Pagination Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-3 mb-3">
              <span aria-hidden="true" className="w-6 h-px bg-[#C9A86A]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C9A86A]">
                {eyebrow}
              </span>
            </div>
            <h2
              id="client-review-heading"
              className="font-serif font-normal text-[clamp(1.75rem,3vw,2.65rem)] leading-[1.12] tracking-[-0.02em] text-[#FAF9F6] pb-0.5 [text-wrap:balance]"
            >
              {heading}
            </h2>
          </div>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPage((p) => stepReviewPage(p, "prev", totalPages))}
              disabled={isAtStart}
              aria-label="Previous client reviews"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] border border-border-glass-dark bg-surface-glass-dark text-[#FAF9F6] hover:border-[#C9A86A] hover:text-[#C9A86A] disabled:opacity-35 disabled:pointer-events-none transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="font-mono text-xs text-[#D4D0C7] tabular-nums px-1">
              {String(clampedPage + 1).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={() => setPage((p) => stepReviewPage(p, "next", totalPages))}
              disabled={isAtEnd}
              aria-label="Next client reviews"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] border border-border-glass-dark bg-surface-glass-dark text-[#FAF9F6] hover:border-[#C9A86A] hover:text-[#C9A86A] disabled:opacity-35 disabled:pointer-events-none transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile & Tablet (< lg): Horizontal Snap Scroll Strip */}
        <div
          className="lg:hidden flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4"
          aria-label="Client reviews carousel"
        >
          {reviews.map((review) => (
            <ReviewCard key={`mob-${review.id}`} review={review} className="shrink-0 w-[82vw] sm:w-[340px] snap-start" />
          ))}
        </div>

        {/* Desktop (>= lg): 4-Column Translucent Dark Glass Strip */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-5">
          {visibleDesktopReviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>

        {/* Minimal Hairline Progress Indicator */}
        <div className="mt-8 flex items-center justify-between gap-4">
          <div
            role="progressbar"
            aria-label="Client reviews page progress"
            aria-valuemin={1}
            aria-valuemax={totalPages}
            aria-valuenow={clampedPage + 1}
            className="flex-1 h-px bg-[rgba(250,249,246,0.12)] relative overflow-hidden"
          >
            <div
              className="h-full bg-[#C9A86A] transition-all duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4D0C7] tabular-nums shrink-0">
            {reviews.length} Verified Commissions
          </span>
        </div>
      </div>
    </section>
  );
}

function ReviewCard({
  review,
  className = "",
}: {
  review: ClientReviewItem;
  className?: string;
}) {
  return (
    <article
      className={`rounded-[4px] bg-surface-glass-dark border border-border-glass-dark p-5 flex flex-col justify-between gap-5 ${className}`}
    >
      <div>
        {/* Source Mark & Tabular-Nums Rating */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(250,249,246,0.08)]">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D4D0C7]">
            {review.source}
          </span>
          <div className="inline-flex items-center gap-1.5">
            <div className="inline-flex items-center gap-0.5 text-[#C9A86A]" aria-hidden="true">
              <Star className="w-3 h-3 fill-current" />
              <Star className="w-3 h-3 fill-current" />
              <Star className="w-3 h-3 fill-current" />
              <Star className="w-3 h-3 fill-current" />
              <Star className="w-3 h-3 fill-current" />
            </div>
            <span className="font-mono text-xs text-[#FAF9F6] tabular-nums font-medium">
              {review.rating}
            </span>
          </div>
        </div>

        {/* Concise Quote */}
        <blockquote className="font-sans text-sm text-[#FAF9F6] leading-relaxed">
          &ldquo;{review.quote}&rdquo;
        </blockquote>
      </div>

      {/* Zero-Pill Monogram Avatar + Client Name & City */}
      <div className="flex items-center gap-3 pt-3 border-t border-[rgba(250,249,246,0.08)]">
        <div
          aria-hidden="true"
          className="w-9 h-9 rounded-[2px] border border-border-glass-dark bg-[#18181C] text-[#C9A86A] font-mono text-xs flex items-center justify-center shrink-0"
        >
          {review.initials}
        </div>
        <div className="min-w-0">
          <div className="font-serif text-sm text-[#FAF9F6] truncate pb-0.5">
            {review.clientName}
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4D0C7] truncate">
            {review.city}
          </div>
        </div>
      </div>
    </article>
  );
}

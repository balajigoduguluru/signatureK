import React from "react";

export function SkeletonBox({ className = "" }: { className?: string }) {
  return <div className={`bg-brandBorder/40 animate-pulse rounded-xl ${className}`} />;
}

export function SkeletonWidget() {
  return (
    <div className="bg-brandSurface border border-brandBorder p-6 rounded-2xl flex items-center gap-4">
      <div className="w-12 h-12 rounded-full bg-brandBorder/40 animate-pulse shrink-0" />
      <div className="space-y-2 flex-1">
        <div className="w-24 h-3 bg-brandBorder/40 animate-pulse rounded" />
        <div className="w-16 h-6 bg-brandBorder/40 animate-pulse rounded" />
      </div>
    </div>
  );
}

export function SkeletonTableRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-brandBorder w-full">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="w-1/3 h-4 bg-brandBorder/40 animate-pulse rounded" />
            <div className="w-1/4 h-3 bg-brandBorder/30 animate-pulse rounded" />
          </div>
          <div className="w-20 h-6 bg-brandBorder/40 animate-pulse rounded-full" />
          <div className="w-16 h-4 bg-brandBorder/30 animate-pulse rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCardGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-brandSurface border border-brandBorder rounded-3xl overflow-hidden p-6 space-y-4">
          <div className="aspect-[16/10] bg-brandBorder/40 animate-pulse rounded-2xl" />
          <div className="w-3/4 h-5 bg-brandBorder/40 animate-pulse rounded" />
          <div className="space-y-2">
            <div className="w-full h-3 bg-brandBorder/30 animate-pulse rounded" />
            <div className="w-2/3 h-3 bg-brandBorder/30 animate-pulse rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

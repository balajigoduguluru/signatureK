"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  FileText,
  LayoutDashboard,
  ShoppingBag,
  User,
} from "lucide-react";
import type { OrderStatus } from "@/types/enums";

export const NAV_ITEMS = [
  { href: "/customer/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customer/orders", label: "Orders", icon: ShoppingBag },
  { href: "/customer/quotations", label: "Quotations", icon: FileText },
  { href: "/customer/notifications", label: "Notifications", icon: Bell },
  { href: "/customer/profile", label: "Profile", icon: User },
] as const;

export const STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_design: "Awaiting Design",
  in_design: "In Design",
  review: "In Review",
  revision_requested: "Revision Requested",
  approved: "Approved",
  printing: "Printing",
  quality_check: "Quality Check",
  dispatched: "Dispatched",
  delivered: "Delivered",
};

export const STATUS_STYLES: Record<OrderStatus, string> = {
  awaiting_design: "bg-brandBg text-brandMuted border-brandBorder",
  in_design: "bg-brandGold/10 text-brandGold border-brandGold/30",
  review: "bg-brandGold/15 text-brandGold border-brandGold/40",
  revision_requested: "bg-brandGold/20 text-brandGold border-brandGold/50",
  approved: "bg-brandGold/10 text-brandGold border-brandGold/30",
  printing: "bg-brandGold/10 text-brandGold border-brandGold/30",
  quality_check: "bg-brandGold/10 text-brandGold border-brandGold/30",
  dispatched: "bg-brandGold/10 text-brandGold border-brandGold/30",
  delivered: "bg-brandBg text-brandDark border-brandBorder",
};

export function formatDate(
  iso: string,
  options?: { month?: "short" | "long" }
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: options?.month ?? "short",
    year: "numeric",
  });
}

export function CustomerNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-brandBorder bg-brandBg/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link href="/customer/dashboard" className="shrink-0">
          <span className="font-serif text-lg tracking-wide text-brandDark">
            SIGNATURE <span className="text-brandGold">K</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === pathname;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-brandDark text-brandSurface"
                    : "text-brandMuted hover:bg-brandSurface hover:text-brandDark"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function LoadingState({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-10 h-10 rounded-full border-2 border-brandBorder border-t-brandGold animate-spin" />
      <p className="font-sans text-brandMuted text-sm">{message}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
      <p className="font-sans text-brandMuted mb-4">{message}</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

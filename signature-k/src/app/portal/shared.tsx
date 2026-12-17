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
import { PreferenceControls } from "@/components/PreferenceControls";

export const PORTAL_NAV_ITEMS = [
  { href: "/portal/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/portal/orders", label: "Orders", icon: ShoppingBag },
  { href: "/portal/quotations", label: "Quotations", icon: FileText },
  { href: "/portal/notifications", label: "Notifications", icon: Bell },
  { href: "/portal/profile", label: "Profile", icon: User },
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
  awaiting_design: "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border",
  in_design: "bg-status-info-bg text-status-info-fg border-status-info-border",
  review: "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
  revision_requested: "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
  approved: "bg-status-info-bg text-status-info-fg border-status-info-border",
  printing: "bg-status-info-bg text-status-info-fg border-status-info-border",
  quality_check: "bg-status-info-bg text-status-info-fg border-status-info-border",
  dispatched: "bg-status-success-bg text-status-success-fg border-status-success-border",
  delivered: "bg-status-success-bg text-status-success-fg border-status-success-border",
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

export function PortalNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-[var(--z-sticky)] border-b border-hairline bg-surface-glass-dark light:bg-surface-glass-light backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <Link
            href="/portal/dashboard"
            aria-label="Signature K Client Portal"
            className="inline-flex items-center gap-2 px-2.5 py-1 border border-hairline-strong rounded-[2px] font-serif text-xs tracking-[0.22em] uppercase text-ink-primary shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            <span aria-hidden="true" className="text-accent-signature-text font-mono text-[11px]">[</span>
            <span>S</span>
            <span aria-hidden="true" className="h-3 w-px bg-current opacity-40" />
            <span>K</span>
            <span aria-hidden="true" className="text-accent-signature-text font-mono text-[11px]">]</span>
          </Link>
          <div className="md:hidden">
            <PreferenceControls compact />
          </div>
        </div>
        <div className="flex items-center gap-3 overflow-x-auto">
          <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Client portal navigation">
            {PORTAL_NAV_ITEMS.map((item) => {
              const isActive = item.href === pathname;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[2px] text-xs uppercase tracking-[0.1em] font-medium transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                    isActive
                      ? "bg-accent-signature text-ink-on-accent font-semibold"
                      : "text-ink-secondary hover:bg-surface-gallery hover:text-ink-primary"
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="hidden md:block shrink-0">
            <PreferenceControls compact />
          </div>
        </div>
      </div>
    </header>
  );
}

export function LoadingState({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-8 h-8 rounded-[2px] border border-hairline-strong border-t-accent-signature animate-spin motion-reduce:animate-none" />
      <p className="font-sans text-ink-muted text-sm">{message}</p>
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
    <div className="bg-surface-elevated border border-hairline rounded-[4px] p-10 text-center">
      <p className="font-sans text-ink-secondary mb-4">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center min-h-[44px] gap-2 px-5 py-2.5 rounded-[2px] bg-accent-signature text-ink-on-accent border border-accent-signature-active/40 font-sans text-xs uppercase tracking-[0.14em] font-semibold hover:bg-accent-signature-hover transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
      >
        Try again
      </button>
    </div>
  );
}

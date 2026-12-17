"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  RefreshCw,
  AlertTriangle,
  FileText,
  Download,
  ExternalLink,
  X,
  Eye,
  CheckCircle2,
} from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  getOrders,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_BADGE_CLASSES,
  formatDesignTier,
  type AdminOrder,
  type OrderStatus,
} from "@/lib/api/admin-ops";
import { FeatureErrorBoundary } from "@/components/FeatureErrorBoundary";
import { SkeletonTableRows } from "@/components/Skeleton";
import { usePreferences } from "@/components/PreferencesProvider";
import { PreferenceControls } from "@/components/PreferenceControls";

const FILTERS: (OrderStatus | "All")[] = [
  "All",
  "awaiting_design",
  "in_design",
  "review",
  "revision_requested",
  "approved",
  "printing",
  "quality_check",
  "dispatched",
  "delivered",
];

function clientName(order: AdminOrder): string {
  return order.users?.name || order.users?.email || "—";
}

export default function AdminOrdersPage() {
  const { formatSize, t } = usePreferences();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<OrderStatus | "All">("All");
  const [reloadKey, setReloadKey] = useState(0);

  // Inspector Drawer state
  const [inspectOrder, setInspectOrder] = useState<AdminOrder | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const lastActiveElementRef = useRef<HTMLElement | null>(null);

  // Bulk selection state
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());

  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Trap focus and handle Escape for inspector drawer with graceful fallback restoration
  useEffect(() => {
    if (!inspectOrder) return;

    lastActiveElementRef.current = document.activeElement as HTMLElement | null;
    const containerNode = tableContainerRef.current;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspectOrder(null);
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const timer = setTimeout(() => {
      if (drawerRef.current) {
        const firstFocusable = drawerRef.current.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        firstFocusable?.focus();
      }
    }, 20);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timer);

      setTimeout(() => {
        const el = lastActiveElementRef.current;
        if (el && document.contains(el)) {
          el.focus();
        } else if (containerNode) {
          containerNode.focus();
        }
      }, 0);
    };
  }, [inspectOrder]);

  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await getOrders();
        setOrders(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load orders. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    void loadOrders();
  }, [reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const filteredOrders =
    activeFilter === "All" ? orders : orders.filter((o) => o.status === activeFilter);

  // TanStack virtualizer for high-volume virtualized rendering
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: filteredOrders.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 64,
    overscan: 15,
  });

  return (
    <div className="p-6 md:p-10 w-full max-w-[1440px] mx-auto pb-32">
      {/* Top Header */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="w-4 h-px bg-accent-signature" />
            <span className="text-[10px] uppercase font-mono tracking-widest text-accent-signature">
              Studio OS Production
            </span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl text-ink-primary mb-2">
            {t.orders.ordersPipeline}
          </h1>
          <p className="font-sans text-ink-muted text-sm max-w-xl">
            {t.orders.ordersPipelineSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PreferenceControls compact />
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 min-h-[44px] bg-surface-elevated border border-hairline hover:border-accent-signature text-ink-primary px-3.5 py-2 rounded-[2px] font-sans text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Queue
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <p className="font-sans text-sm">{error}</p>
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedOrderIds.size > 0 && (
        <div className="mb-4 p-3 rounded-[4px] bg-surface-elevated border border-accent-signature/40 flex items-center justify-between gap-4 animate-fade-in motion-reduce:animate-none shadow-plate">
          <div className="flex items-center gap-2 text-xs text-ink-primary font-medium tabular-nums">
            <span className="w-2 h-2 rounded-[2px] bg-accent-signature" />
            <span>{selectedOrderIds.size} orders selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedOrderIds(new Set())}
              className="px-2.5 py-1 text-xs text-ink-muted hover:text-ink-primary rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <FeatureErrorBoundary featureName="Orders Table">
        {/* Table container with bg-white class preserved for existing test selector compatibility */}
        <div className="bg-white dark:bg-surface-elevated border border-hairline rounded-xl shadow-plate overflow-hidden">
          
          {/* Filters Bar */}
          <div className="p-5 border-b border-hairline">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="font-serif text-xl text-ink-primary">{t.orders.allOrders}</h2>
              <span className="text-xs text-ink-muted font-mono tabular-nums">
                {filteredOrders.length} active monographs
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((filter) => {
                const isSelected = activeFilter === filter;
                return (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-3 py-1.5 text-xs font-sans font-medium rounded-[2px] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                      isSelected
                        ? "bg-accent-signature text-ink-on-accent font-semibold shadow-xs"
                        : "bg-surface-canvas text-ink-secondary hover:text-accent-signature border border-hairline"
                    }`}
                  >
                    {filter === "All" ? "All Queue" : ORDER_STATUS_LABELS[filter]}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="p-6">
              <SkeletonTableRows rows={6} />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-16 text-center text-ink-muted font-sans text-sm">
              No monograph orders found in this production stage.
            </div>
          ) : (
            <div
              ref={tableContainerRef}
              tabIndex={-1}
              className="max-h-[620px] overflow-y-auto relative w-full focus:outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-accent-signature"
            >
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-20 bg-surface-glass-dark light:bg-surface-glass-light backdrop-blur-md border-b border-hairline shadow-xs">
                  <tr className="text-ink-muted font-sans text-[11px] uppercase tracking-wider">
                    <th className="p-3.5 pl-6 font-medium w-1/6">Order Code</th>
                    <th className="p-3.5 font-medium w-1/5">Client</th>
                    <th className="p-3.5 font-medium w-1/6">Design Tier</th>
                    <th className="p-3.5 font-medium w-1/5">Stage</th>
                    <th className="p-3.5 font-medium w-[12%]">Revisions</th>
                    <th className="p-3.5 pr-6 font-medium w-[15%]">Actions</th>
                  </tr>
                </thead>
                <tbody
                  style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    position: "relative",
                  }}
                >
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const order = filteredOrders[virtualRow.index];
                    const isInspecting = inspectOrder?.id === order.id;
                    return (
                      <tr
                        key={order.id}
                        ref={rowVirtualizer.measureElement}
                        data-index={virtualRow.index}
                        className={`absolute top-0 left-0 w-full border-b border-hairline hover:bg-surface-gallery/60 transition-colors flex items-center ${
                          isInspecting ? "bg-surface-gallery border-accent-signature/30" : ""
                        }`}
                        style={{
                          transform: `translateY(${virtualRow.start}px)`,
                          height: `${virtualRow.size}px`,
                        }}
                      >
                        <td className="p-3.5 pl-6 w-1/6 truncate">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="inline-flex items-center min-h-[44px] font-mono text-xs font-semibold text-accent-signature-text hover:underline transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px]"
                          >
                            {order.order_code}
                          </Link>
                        </td>
                        <td className="p-3.5 w-1/5 truncate">
                          <p className="font-sans text-xs text-ink-primary font-medium">{clientName(order)}</p>
                        </td>
                        <td className="p-3.5 font-sans text-xs text-ink-secondary w-1/6 truncate">
                          <span>{formatDesignTier(order.design_tier)}</span>
                          <span className="block text-[11px] text-ink-muted tabular-nums">
                            {formatSize(order.size_tier)}
                          </span>
                        </td>
                        <td className="p-3.5 w-1/5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-medium font-sans border ${
                              ORDER_STATUS_BADGE_CLASSES[order.status] ?? "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border"
                            }`}
                          >
                            {ORDER_STATUS_LABELS[order.status] ?? order.status}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-xs text-ink-secondary w-[12%] tabular-nums">
                          {order.revisions_used}/{order.revisions_included}
                        </td>
                        <td className="p-3.5 pr-6 font-sans text-xs text-ink-muted w-[15%] flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectOrder(order)}
                            aria-label={`Inspect order ${order.order_code}`}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[2px] hover:bg-surface-elevated text-ink-muted hover:text-accent-signature transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                            title="Quick Inspect Drawer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="inline-flex items-center min-h-[44px] px-2 text-[11px] text-ink-muted hover:text-ink-primary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px] whitespace-nowrap"
                          >
                            Full Details →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-3.5 border-t border-hairline flex items-center justify-between text-xs text-ink-muted">
            <span className="font-mono tabular-nums">
              Showing {filteredOrders.length} order{filteredOrders.length === 1 ? "" : "s"}
            </span>
            <span className="text-[11px] text-ink-faint">
              Press ⌘K to lookup any order ID instantly
            </span>
          </div>
        </div>
      </FeatureErrorBoundary>

      {/* SLIDE-OVER ORDER INSPECTOR DRAWER */}
      {inspectOrder && (
        <div
          className="fixed inset-0 z-[var(--z-drawer,60)] flex justify-end bg-surface-scrim backdrop-blur-xs animate-fade-in motion-reduce:animate-none"
          onClick={() => setInspectOrder(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Order Inspector: ${inspectOrder.order_code}`}
        >
          <div
            ref={drawerRef}
            className="w-full max-w-lg bg-surface-elevated border-l border-hairline h-full flex flex-col shadow-drawer animate-slide-left motion-reduce:animate-none p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-4 border-b border-hairline mb-6">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-accent-signature block">
                  Studio Monograph Inspector
                </span>
                <h3 className="font-serif text-2xl text-ink-primary font-medium tracking-tight">
                  {inspectOrder.order_code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectOrder(null)}
                aria-label="Close Inspector Drawer"
                className="p-1.5 rounded-[2px] text-ink-muted hover:text-ink-primary hover:bg-surface-gallery transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stage & Details */}
            <div className="space-y-6 flex-1 text-xs">
              {/* Stage status */}
              <div className="p-4 rounded-[4px] bg-surface-canvas border border-hairline flex items-center justify-between">
                <div>
                  <span className="text-ink-muted block text-[11px]">Active Production Stage</span>
                  <span className="font-medium text-ink-primary text-sm mt-0.5 block">
                    {ORDER_STATUS_LABELS[inspectOrder.status]}
                  </span>
                </div>
                <Link
                  href={`/admin/orders/${inspectOrder.id}`}
                  className="px-3 py-1.5 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent text-[11px] font-medium uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                >
                  Manage Stage
                </Link>
              </div>

              {/* Client & Specs */}
              <div className="space-y-3 p-4 rounded-[4px] bg-surface-canvas border border-hairline">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Client / Studio:</span>
                  <span className="font-medium text-ink-primary">{clientName(inspectOrder)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Design Tier:</span>
                  <span className="font-medium text-ink-primary">{formatDesignTier(inspectOrder.design_tier)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Format Size:</span>
                  <span className="font-medium text-ink-primary tabular-nums">{formatSize(inspectOrder.size_tier)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Print Collection:</span>
                  <span className="font-medium text-ink-primary">{inspectOrder.print_collection || "Luxe"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Cover Finish:</span>
                  <span className="font-medium text-ink-primary">{inspectOrder.finish || "Italian Leather"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Sheets / Spreads:</span>
                  <span className="font-medium text-ink-primary tabular-nums">{inspectOrder.sheet_count} Sheets</span>
                </div>
              </div>

              {/* Google Drive Link Check */}
              {inspectOrder.drive_link && (
                <div className="p-4 rounded-[4px] bg-surface-canvas border border-hairline space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted text-[11px]">Client Asset Folder</span>
                    <span className="text-status-success-fg text-[10px] font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Link Attached
                    </span>
                  </div>
                  <a
                    href={inspectOrder.drive_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-accent-signature hover:underline text-xs break-all focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px]"
                  >
                    <span>Open Google Drive Assets</span>
                    <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                  </a>
                </div>
              )}

              {/* Quick PDF Job Ticket & Invoice Download */}
              <div className="p-4 rounded-[4px] bg-surface-canvas border border-hairline space-y-3">
                <span className="text-ink-muted block text-[11px] font-medium uppercase tracking-wider">
                  Atelier Documentation
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`/api/orders/${inspectOrder.id}/pdf?type=invoice`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-[2px] bg-surface-elevated border border-hairline text-ink-primary hover:border-accent-signature text-[11px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                  >
                    <Download className="w-3.5 h-3.5 text-accent-signature" />
                    <span>PDF Invoice</span>
                  </a>
                  <a
                    href={`/api/orders/${inspectOrder.id}/pdf?type=quotation`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 p-2 rounded-[2px] bg-surface-elevated border border-hairline text-ink-primary hover:border-accent-signature text-[11px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                  >
                    <FileText className="w-3.5 h-3.5 text-accent-signature" />
                    <span>Job Ticket</span>
                  </a>
                </div>
              </div>

              {/* Assigned Designer */}
              <div className="p-4 rounded-[4px] bg-surface-canvas border border-hairline">
                <span className="text-ink-muted block text-[11px]">Assigned Designer</span>
                <span className="font-medium text-ink-primary text-sm mt-0.5 block">
                  {inspectOrder.designer_name || "Unassigned"}
                </span>
              </div>
            </div>

            {/* Bottom action to full editor */}
            <div className="pt-4 border-t border-hairline mt-6">
              <Link
                href={`/admin/orders/${inspectOrder.id}`}
                className="w-full inline-flex items-center justify-center gap-2 py-3 bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent text-xs uppercase tracking-wider font-semibold rounded-[2px] transition-colors text-center focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Open Full Production Controller</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

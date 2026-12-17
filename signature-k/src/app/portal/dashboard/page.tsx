"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  MessageSquare,
  ShoppingBag,
  ShieldCheck,
  Download,
  ChevronRight,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import {
  getCurrentUser,
  listNotifications,
  listOrders,
} from "@/lib/api/customer";
import type {
  Notification,
  Order,
  User as UserProfile,
} from "@/types/database";
import {
  ErrorState,
  LoadingState,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
} from "../shared";

interface DashboardData {
  user: UserProfile;
  orders: Order[];
  notifications: Notification[];
}

function firstName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[0] || name;
}

function timeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function KpiCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </p>
        <div className="w-8 h-8 rounded-[2px] bg-surface-canvas flex items-center justify-center text-accent-signature-text border border-hairline flex-shrink-0">
          {icon}
        </div>
      </div>
      <p className="font-serif text-3xl text-ink-primary leading-none tabular-nums font-normal pb-0.5">
        {value}
      </p>
    </div>
  );
}

export default function PortalDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [user, orders, notifications] = await Promise.all([
          getCurrentUser(),
          listOrders(),
          listNotifications(),
        ]);
        setData({ user, orders, notifications });
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your dashboard."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadDashboard();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const orders = data?.orders ?? [];
  const notifications = data?.notifications ?? [];

  const activeOrders = orders.filter((o) => o.status !== "delivered").length;
  const pendingRevisions = orders.filter(
    (o) => o.status === "revision_requested"
  ).length;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const kpis = [
    {
      label: "Active Monographs",
      value: activeOrders,
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      label: "Proof Reviews",
      value: pendingRevisions,
      icon: <MessageSquare className="w-4 h-4" />,
    },
    {
      label: "Studio Notes",
      value: unreadCount,
      icon: <Bell className="w-4 h-4" />,
    },
  ];

  const primaryOrder = orders[0];
  const recentOrders = orders.slice(0, 5);

  return (
    <>
      {loading ? (
        <LoadingState message="Connecting to atelier..." />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : data ? (
        <div className="space-y-8">
          {/* Greeting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-hairline">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-accent-signature font-mono mb-1">
                Client Portal · Atelier Workspace
              </div>
              <h1 className="font-serif text-3xl md:text-4xl text-ink-primary">
                {timeOfDayGreeting()},{" "}
                <span className="text-accent-signature italic font-normal">
                  {firstName(data.user.name)}
                </span>
              </h1>
              <p className="font-sans text-ink-muted text-sm mt-1">
                Track active bookbinding progress, download signed invoices, and review proofs.
              </p>
            </div>

            <Link
              href="/portal/orders"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent text-xs uppercase tracking-wider font-semibold transition-all shadow-plate focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>New Monograph Order</span>
            </Link>
          </div>

          {/* ACTIVE ORDER MILESTONE TRACKER */}
          {primaryOrder && (
            <div className="p-6 sm:p-8 rounded-[4px] bg-surface-elevated border border-hairline shadow-monograph relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline mb-6">
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-widest text-accent-signature block">
                    Active Production Queue
                  </span>
                  <div className="flex items-center gap-3 mt-1">
                    <h2 className="font-serif text-2xl text-ink-primary font-medium">
                      Order {primaryOrder.order_code}
                    </h2>
                    <span className="text-xs px-2.5 py-0.5 rounded-[2px] border border-hairline bg-surface-canvas text-ink-secondary tabular-nums">
                      {primaryOrder.design_tier} Layout · {primaryOrder.sheet_count} Spreads
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/orders/${primaryOrder.id}/pdf?type=invoice`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-surface-canvas border border-hairline text-ink-secondary hover:text-ink-primary text-xs transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-accent-signature" />
                    <span>Download Invoice</span>
                  </a>
                  <Link
                    href={`/contact?orderId=${primaryOrder.order_code}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-surface-canvas border border-hairline text-ink-secondary hover:text-ink-primary text-xs transition-colors"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-accent-signature" />
                    <span>Studio Support</span>
                  </Link>
                </div>
              </div>

              {/* 6-Stage Visual Milestone Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-6">
                {[
                  { key: "received", label: "1. Received", active: true },
                  { key: "verified", label: "2. Verified", active: primaryOrder.status !== "awaiting_design" },
                  { key: "in_design", label: "3. In Design", active: ["in_design", "review", "revision_requested", "approved", "printing", "quality_check", "dispatched", "delivered"].includes(primaryOrder.status) },
                  { key: "review", label: "4. Proof Review", active: ["review", "approved", "printing", "quality_check", "dispatched", "delivered"].includes(primaryOrder.status) },
                  { key: "printing", label: "5. Hand Binding", active: ["printing", "quality_check", "dispatched", "delivered"].includes(primaryOrder.status) },
                  { key: "dispatched", label: "6. Dispatched", active: ["dispatched", "delivered"].includes(primaryOrder.status) },
                ].map((step) => (
                  <div
                    key={step.key}
                    className={`p-3 rounded-[4px] border text-center transition-all ${
                      step.active
                        ? "bg-accent-signature/10 border-accent-signature/40 text-ink-primary"
                        : "bg-surface-canvas border-hairline text-ink-faint"
                    }`}
                  >
                    <div className="text-[10px] font-mono tracking-widest uppercase mb-1">
                      {step.active ? "Completed / In Progress" : "Queued"}
                    </div>
                    <div className="font-sans text-xs font-medium">
                      {step.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Next Expected Action Banner */}
              <div className="p-4 rounded-[4px] bg-surface-canvas border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-accent-signature flex-shrink-0" />
                  <div>
                    <span className="font-medium text-ink-primary block">
                      Next Action:{" "}
                      {primaryOrder.status === "review"
                        ? "Review Digital Monograph Proof"
                        : primaryOrder.status === "revision_requested"
                        ? "Studio Implementing Revisions"
                        : "Assets Verified — No Action Required"}
                    </span>
                    <span className="text-ink-muted text-[11px]">
                      Our bookbinders will update your digital docket upon completing the current stage.
                    </span>
                  </div>
                </div>

                <Link
                  href="/portal/orders"
                  className="shrink-0 text-accent-signature hover:underline text-xs flex items-center gap-1 font-medium"
                >
                  <span>View Full Order Docket</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* KPI Hairline Ledger */}
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline border border-hairline bg-surface-elevated rounded-[4px] shadow-plate">
            {kpis.map((kpi) => (
              <KpiCard
                key={kpi.label}
                label={kpi.label}
                value={kpi.value}
                icon={kpi.icon}
              />
            ))}
          </div>

          {/* Recent orders */}
          <div className="bg-surface-elevated border border-hairline rounded-xl overflow-hidden shadow-plate">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink-primary font-medium">
                Recent Monograph Orders
              </h2>
              <Link
                href="/portal/orders"
                className="font-sans text-xs text-accent-signature hover:underline transition-colors"
              >
                View all orders →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-sans text-ink-muted text-sm mb-4">
                  You haven&apos;t placed any monograph orders yet.
                </p>
                <Link
                  href="/portal/orders"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-accent-signature text-surface-canvas font-sans text-xs uppercase tracking-wider font-semibold"
                >
                  Place your first order
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-hairline bg-surface-canvas/50">
                      <th className="px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        Order Code
                      </th>
                      <th className="px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        Placed On
                      </th>
                      <th className="px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        Design Tier
                      </th>
                      <th className="px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                        Stage
                      </th>
                      <th className="px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-wider text-ink-muted text-right">
                        Invoice
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-hairline last:border-0 hover:bg-surface-canvas/60 transition-colors text-xs"
                      >
                        <td className="px-6 py-3.5">
                          <Link
                            href="/portal/orders"
                            className="font-mono font-medium text-accent-signature hover:underline"
                          >
                            {order.order_code}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5 text-ink-muted tabular-nums">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="px-6 py-3.5 text-ink-secondary capitalize">
                          {order.design_tier}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-medium border ${STATUS_STYLES[order.status]}`}
                          >
                            {STATUS_LABELS[order.status]}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <a
                            href={`/api/orders/${order.id}/pdf?type=invoice`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink-primary"
                          >
                            <Download className="w-3 h-3 text-accent-signature" />
                            <span>PDF</span>
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 30-Day Retention Notice */}
          <div className="p-4 rounded-lg bg-surface-elevated/70 border border-hairline flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-accent-signature mt-0.5 flex-shrink-0" />
            <div className="text-xs space-y-1">
              <span className="font-medium text-ink-primary block">
                30-Day Working Asset Archival Policy
              </span>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                Client RAW files and master spreads are retained in our secure working drive for exactly 30 days following project sign-off, after which they are permanently purged. Final print-ready vectors and financial accounting receipts remain archived indefinitely.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

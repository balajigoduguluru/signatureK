"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Layers,
  FileText,
  Inbox,
  ExternalLink,
  MoreVertical,
  Loader2
} from "lucide-react";
import { getAdminKPIs, getRecentOrders, ORDER_STATUS_LABELS as STATUS_LABELS, ORDER_STATUS_BADGE_CLASSES as STATUS_BADGE_CLASSES, type DashboardKPI, type Order, type OrderStatus } from "@/lib/api/admin-ops";
import { usePreferences } from "@/components/PreferencesProvider";
import { PreferenceControls } from "@/components/PreferenceControls";

const FILTERS: (OrderStatus | "All")[] = ["All", "in_design", "printing", "delivered"];

// Icon mapping helper for dynamic KPIs
const getIcon = (label: string) => {
  if (label.includes("Orders")) return <Layers className="w-5 h-5 text-brandGold" />;
  if (label.includes("Photographers")) return <Inbox className="w-5 h-5" />;
  if (label.includes("Enquiries")) return <FileText className="w-5 h-5" />;
  return <Inbox className="w-5 h-5" />;
};

export default function AdminDashboardPage() {
  const { formatPrice, t } = usePreferences();
  const [activeFilter, setActiveFilter] = useState("All");
  const [kpis, setKpis] = useState<DashboardKPI[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [kpiData, orderData] = await Promise.all([
          getAdminKPIs(),
          getRecentOrders()
        ]);
        setKpis(kpiData);
        setOrders(orderData);
      } catch (error) {
        console.error("Error loading dashboard data", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredOrders = activeFilter === "All"
    ? orders
    : orders.filter(o => o.status === activeFilter);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 w-full max-w-[1440px] mx-auto pb-32">
      <div className="mb-8 pb-6 border-b border-hairline flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="w-4 h-px bg-accent-signature" aria-hidden="true" />
            <span className="text-[10px] uppercase font-mono tracking-widest text-accent-signature-text">
              Studio OS Overview
            </span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl text-ink-primary pb-0.5 mb-1">
            {t.orders.commandCenter}
          </h1>
          <p className="font-sans text-ink-muted text-sm">{t.orders.commandCenterSubtitle}</p>
        </div>
        <PreferenceControls compact />
      </div>

      {/* Utilitarian Hairline KPI Ledger */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline border border-hairline bg-surface-elevated rounded-[4px] mb-10 shadow-plate">
        {kpis.map((kpi, i) => (
          <div key={i} className="p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                {kpi.label}
              </p>
              <div className="w-8 h-8 rounded-[2px] bg-surface-canvas border border-hairline flex items-center justify-center text-accent-signature-text shrink-0">
                {getIcon(kpi.label)}
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-serif text-3xl text-ink-primary leading-none tabular-nums pb-0.5">
                {kpi.type === "currency" ? formatPrice(kpi.value) : kpi.value}
              </p>
              {kpi.trend !== "—" && (
                <span
                  className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-[2px] border tabular-nums ${
                    kpi.isPositive
                      ? "bg-status-success-bg text-status-success-fg border-status-success-border"
                      : "bg-status-danger-bg text-status-danger-fg border-status-danger-border"
                  }`}
                >
                  {kpi.trend}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders Table */}
        <div className="lg:col-span-3 bg-surface-elevated border border-hairline rounded-[4px] shadow-plate overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-hairline flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h2 className="font-serif text-2xl text-ink-primary pb-0.5">{t.orders.recentOrders}</h2>

            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-sans font-medium rounded-[2px] border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                    activeFilter === filter
                      ? "bg-accent-signature text-ink-on-accent border-accent-signature-active/40 font-semibold"
                      : "bg-surface-canvas text-ink-secondary border-hairline hover:text-ink-primary"
                  }`}
                >
                  {filter === "All" ? "All" : STATUS_LABELS[filter]}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-canvas/70 text-ink-muted font-sans text-[11px] uppercase tracking-wider border-b border-hairline">
                  <th className="p-4 pl-6 font-medium">Order ID</th>
                  <th className="p-4 font-medium">Client</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 pr-6 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-ink-muted font-sans text-sm">
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order, i) => (
                    <tr key={i} className="border-b border-hairline hover:bg-surface-gallery/50 transition-colors">
                      <td className="p-4 pl-6">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-mono text-xs font-semibold text-accent-signature-text hover:underline transition-colors rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                        >
                          {order.orderCode}
                        </Link>
                      </td>
                      <td className="p-4">
                        <p className="font-sans text-sm text-ink-primary font-medium">{order.client}</p>
                        <p className="text-xs text-ink-muted tabular-nums">{order.date}</p>
                      </td>
                      <td className="p-4 font-mono text-sm text-ink-primary font-medium tabular-nums">
                        {order.amount !== null ? formatPrice(order.amount) : "—"}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-[2px] text-[11px] font-medium font-sans border ${
                            STATUS_BADGE_CLASSES[order.status] ??
                            "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border"
                          }`}
                        >
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <button
                          type="button"
                          aria-label={`Order actions for ${order.orderCode}`}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-[2px] text-ink-muted hover:text-ink-primary hover:bg-surface-gallery transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-hairline text-center">
            <Link
              href="/admin/orders"
              className="text-xs font-sans font-medium uppercase tracking-[0.12em] text-accent-signature-text hover:underline transition-colors inline-flex items-center gap-1.5 rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <span>View All Orders</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

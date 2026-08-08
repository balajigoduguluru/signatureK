"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, AlertTriangle } from "lucide-react";
import {
  getOrders,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_BADGE_CLASSES,
  formatDateTime,
  formatDesignTier,
  type AdminOrder,
  type OrderStatus,
} from "@/lib/api/admin-ops";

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
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<OrderStatus | "All">("All");

  const [reloadKey, setReloadKey] = useState(0);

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

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2">Orders Pipeline</h1>
          <p className="font-sans text-brandMuted text-sm">Manage and track all client album orders.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-8 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <p className="font-sans text-sm">{error}</p>
        </div>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-brandBorder">
          <h2 className="font-serif text-2xl text-brandDark mb-4">All Orders</h2>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg transition-colors ${
                  activeFilter === filter
                    ? "bg-brandGold text-brandDark"
                    : "bg-brandBg text-brandMuted hover:text-brandGold"
                }`}
              >
                {filter === "All" ? "All" : ORDER_STATUS_LABELS[filter]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Order Code</th>
                <th className="p-4 font-medium">Client</th>
                <th className="p-4 font-medium">Design Tier</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Revisions</th>
                <th className="p-4 pr-6 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-brandGold mx-auto" />
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-brandMuted font-sans text-sm">
                    No orders found for this filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b border-brandBorder hover:bg-brandBg/30 transition-colors">
                    <td className="p-4 pl-6">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-sans text-sm font-semibold text-brandDark hover:text-brandGold transition-colors"
                      >
                        {order.order_code}
                      </Link>
                    </td>
                    <td className="p-4">
                      <p className="font-sans text-sm text-brandDark font-medium">{clientName(order)}</p>
                    </td>
                    <td className="p-4 font-sans text-sm text-brandDark">
                      {formatDesignTier(order.design_tier)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans ${
                          ORDER_STATUS_BADGE_CLASSES[order.status] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                    </td>
                    <td className="p-4 font-sans text-sm text-brandDark">
                      {order.revisions_used}/{order.revisions_included}
                    </td>
                    <td className="p-4 pr-6 font-sans text-sm text-brandMuted">
                      {formatDateTime(order.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

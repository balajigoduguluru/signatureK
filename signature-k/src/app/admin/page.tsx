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
import { formatINR } from "@/lib/utils/currency";

const FILTERS: (OrderStatus | "All")[] = ["All", "in_design", "printing", "delivered"];

// Icon mapping helper for dynamic KPIs
const getIcon = (label: string) => {
  if (label.includes("Orders")) return <Layers className="w-5 h-5 text-brandGold" />;
  if (label.includes("Photographers")) return <Inbox className="w-5 h-5" />;
  if (label.includes("Enquiries")) return <FileText className="w-5 h-5" />;
  return <Inbox className="w-5 h-5" />;
};

export default function AdminDashboardPage() {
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
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      
      <div className="mb-10">
        <h1 className="font-serif text-4xl text-brandDark mb-2">Command Center</h1>
        <p className="font-sans text-brandMuted text-sm">System overview and order pipeline management.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-white border border-brandBorder p-6 rounded-2xl shadow-sm flex items-center gap-4 hover:border-brandGold transition-colors group">
            <div className="w-12 h-12 rounded-full bg-brandBg flex items-center justify-center text-brandDark border border-brandBorder group-hover:scale-105 transition-transform">
              {getIcon(kpi.label)}
            </div>
            <div>
              <p className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-1">{kpi.label}</p>
              <div className="flex items-baseline gap-2">
                <p className="font-serif text-2xl text-brandDark leading-none">
                  {kpi.type === 'currency' ? formatINR(kpi.value) : kpi.value}
                </p>
                {kpi.trend !== "—" && (
                  <span className={`text-[0.65rem] font-bold px-1.5 py-0.5 rounded-full ${kpi.isPositive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                    {kpi.trend}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Recent Orders Table */}
        <div className="lg:col-span-3 bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-brandBorder flex flex-col md:flex-row justify-between items-center gap-4">
            <h2 className="font-serif text-2xl text-brandDark">Recent Orders</h2>
            
            <div className="flex bg-brandBg p-1 rounded-lg">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-4 py-1.5 text-xs font-sans font-medium rounded-md transition-colors ${
                    activeFilter === filter ? "bg-white text-brandDark shadow-sm" : "text-brandMuted hover:text-brandDark"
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
                <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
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
                    <td colSpan={5} className="p-8 text-center text-brandMuted font-sans text-sm">
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order, i) => (
                    <tr key={i} className="border-b border-brandBorder hover:bg-brandBg/30 transition-colors">
                      <td className="p-4 pl-6">
                        <Link href={`/admin/orders/${order.id}`} className="font-sans text-sm font-semibold text-brandDark hover:text-brandGold transition-colors">
                          {order.orderCode}
                        </Link>
                      </td>
                      <td className="p-4">
                        <p className="font-sans text-sm text-brandDark font-medium">{order.client}</p>
                        <p className="text-xs text-brandMuted">{order.date}</p>
                      </td>
                      <td className="p-4 font-sans text-sm text-brandDark font-medium">
                        {order.amount !== null ? formatINR(order.amount) : "—"}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans ${
                          STATUS_BADGE_CLASSES[order.status] ?? 'bg-gray-100 text-gray-700'
                        }`}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <button className="text-brandMuted hover:text-brandDark p-1 transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 border-t border-brandBorder text-center">
            <Link href="/admin/orders" className="text-sm font-sans font-medium text-brandGold hover:text-brandDark transition-colors inline-flex items-center gap-1">
              View All Orders <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

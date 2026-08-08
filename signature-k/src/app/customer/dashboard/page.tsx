"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, MessageSquare, ShoppingBag } from "lucide-react";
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
    <div className="bg-brandSurface border border-brandBorder rounded-2xl p-6 flex items-center gap-4">
      <div className="w-12 h-12 rounded-full bg-brandBg flex items-center justify-center text-brandGold border border-brandBorder">
        {icon}
      </div>
      <div>
        <p className="font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted mb-1">
          {label}
        </p>
        <p className="font-serif text-3xl text-brandDark leading-none">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function CustomerDashboardPage() {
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
      label: "Active Orders",
      value: activeOrders,
      icon: <ShoppingBag className="w-5 h-5" />,
    },
    {
      label: "Pending Revisions",
      value: pendingRevisions,
      icon: <MessageSquare className="w-5 h-5" />,
    },
    {
      label: "Unread Notifications",
      value: unreadCount,
      icon: <Bell className="w-5 h-5" />,
    },
  ];

  const recentOrders = orders.slice(0, 5);
  const recentNotifications = notifications.slice(0, 4);

  return (
    <>
      {loading ? (
        <LoadingState message="Loading your dashboard…" />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : data ? (
        <>
          {/* Greeting */}
          <div className="mb-10">
            <h1 className="font-serif text-3xl md:text-4xl text-brandDark mb-2">
              {timeOfDayGreeting()},{" "}
              <span className="text-brandGold">
                {firstName(data.user.name)}
              </span>
            </h1>
            <p className="font-sans text-brandMuted">
              Here&apos;s what&apos;s happening with your albums today.
            </p>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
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
          <div className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden mb-10">
            <div className="px-6 py-5 border-b border-brandBorder flex items-center justify-between">
              <h2 className="font-serif text-xl text-brandDark">
                Recent Orders
              </h2>
              <Link
                href="/customer/orders"
                className="font-sans text-sm text-brandGold hover:text-brandGoldHover transition-colors"
              >
                View all
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-sans text-brandMuted mb-4">
                  You haven&apos;t placed any orders yet.
                </p>
                <Link
                  href="/customer/orders"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors"
                >
                  Place your first order
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-brandBorder">
                      <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                        Order
                      </th>
                      <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                        Placed On
                      </th>
                      <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                        Design Tier
                      </th>
                      <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-brandBorder last:border-0 hover:bg-brandBg/60 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            href="/customer/orders"
                            className="font-sans text-sm text-brandDark hover:text-brandGold transition-colors"
                          >
                            {order.order_code}
                          </Link>
                        </td>
                        <td className="px-6 py-4 font-sans text-sm text-brandMuted">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="px-6 py-4 font-sans text-sm text-brandMuted capitalize">
                          {order.design_tier}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full border font-sans text-xs font-medium ${STATUS_STYLES[order.status]}`}
                          >
                            {STATUS_LABELS[order.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent notifications */}
          <div className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-brandBorder flex items-center justify-between">
              <h2 className="font-serif text-xl text-brandDark">
                Notifications
              </h2>
              <Link
                href="/customer/notifications"
                className="font-sans text-sm text-brandGold hover:text-brandGoldHover transition-colors"
              >
                View all
              </Link>
            </div>

            {recentNotifications.length === 0 ? (
              <p className="p-10 font-sans text-brandMuted text-center">
                No notifications yet. We&apos;ll keep you posted here.
              </p>
            ) : (
              <ul className="divide-y divide-brandBorder">
                {recentNotifications.map((notification) => (
                  <li
                    key={notification.id}
                    className="px-6 py-4 flex items-start gap-3"
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        notification.is_read ? "bg-brandBorder" : "bg-brandGold"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-sans text-sm text-brandDark">
                        {notification.title}
                      </p>
                      <p className="font-sans text-sm text-brandMuted mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="font-sans text-xs text-brandMuted mt-1">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : null}
    </>
  );
}

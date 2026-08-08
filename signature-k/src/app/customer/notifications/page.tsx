"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCheck } from "lucide-react";
import { listNotifications, markNotificationRead } from "@/lib/api/customer";
import type { Notification } from "@/types/database";
import type { NotificationType } from "@/types/enums";
import { ErrorState, LoadingState, formatDate } from "../shared";

const TYPE_LABELS: Record<NotificationType, string> = {
  order_update: "Order update",
  revision_request: "Revision request",
  quotation: "Quotation",
  refund_update: "Refund update",
  general: "General",
};

type Filter = "all" | "unread";

export default function CustomerNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[] | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [markingIds, setMarkingIds] = useState<Set<string>>(new Set());
  const [markAllLoading, setMarkAllLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadNotifications() {
      try {
        const rows = await listNotifications();
        setNotifications(rows);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load your notifications."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadNotifications();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const list = notifications ?? [];
  const unreadCount = list.filter((n) => !n.is_read).length;
  const visible =
    filter === "all" ? list : list.filter((n) => !n.is_read);

  const handleMarkRead = async (id: string) => {
    if (markingIds.has(id)) return;
    setMarkingIds((prev) => new Set(prev).add(id));
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        (prev ?? []).map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark this notification as read."
      );
    } finally {
      setMarkingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleMarkAllRead = async () => {
    const unread = list.filter((n) => !n.is_read);
    if (unread.length === 0) return;
    setMarkAllLoading(true);
    setError(null);
    try {
      await Promise.all(
        unread.map((n) => markNotificationRead(n.id))
      );
      setNotifications((prev) =>
        (prev ?? []).map((n) => ({ ...n, is_read: true }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark all notifications as read."
      );
    } finally {
      setMarkAllLoading(false);
    }
  };

  return (
    <>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl text-brandDark mb-2">
            Notifications
          </h1>
          <p className="font-sans text-brandMuted">
            Updates on your orders, revisions and quotations.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => void handleMarkAllRead()}
            disabled={markAllLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-brandGold/40 text-brandGold font-sans text-sm font-medium hover:bg-brandGold/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            {markAllLoading ? "Marking…" : `Mark all read (${unreadCount})`}
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-6">
        {(["all", "unread"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors cursor-pointer ${
              filter === f
                ? "bg-brandGold text-black"
                : "text-brandMuted hover:bg-brandSurface hover:text-brandDark"
            }`}
          >
            {f === "all" ? `All (${list.length})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading notifications…" />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : visible.length === 0 ? (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandMuted mx-auto mb-4">
            <BellRing className="w-6 h-6" />
          </div>
          <p className="font-sans text-brandMuted">
            {filter === "unread"
              ? "No unread notifications. You're all caught up."
              : "No notifications yet. We'll keep you posted here."}
          </p>
        </div>
      ) : (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden">
          <ul className="divide-y divide-brandBorder">
            {visible.map((notification) => {
              const isMarking = markingIds.has(notification.id);
              return (
                <li
                  key={notification.id}
                  className={`flex items-start gap-4 px-6 py-5 transition-colors ${
                    notification.is_read
                      ? "opacity-70"
                      : "bg-brandGold/5 hover:bg-brandGold/10"
                  }`}
                >
                  <button
                    onClick={() => {
                      if (!notification.is_read) {
                        void handleMarkRead(notification.id);
                      }
                    }}
                    className="mt-1.5 w-3 h-3 rounded-full shrink-0 border transition-colors cursor-pointer disabled:cursor-default"
                    aria-label={
                      notification.is_read
                        ? "Read"
                        : "Mark as read"
                    }
                    disabled={notification.is_read || isMarking}
                    style={
                      notification.is_read
                        ? { backgroundColor: "transparent", borderColor: "var(--color-brandBorder)" }
                        : { backgroundColor: "var(--color-brandGold)", borderColor: "var(--color-brandGold)" }
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p
                        className={`font-sans text-sm ${
                          notification.is_read
                            ? "text-brandMuted"
                            : "text-brandDark font-semibold"
                        }`}
                      >
                        {notification.title}
                      </p>
                      <span className="font-sans text-[0.65rem] uppercase tracking-wider text-brandMuted px-2 py-0.5 rounded-full border border-brandBorder">
                        {TYPE_LABELS[notification.type] ?? notification.type}
                      </span>
                    </div>
                    <p className="font-sans text-sm text-brandMuted">
                      {notification.message}
                    </p>
                    <p className="font-sans text-xs text-brandMuted mt-1.5">
                      {formatDate(notification.created_at)}
                    </p>
                  </div>
                  {!notification.is_read && (
                    <button
                      onClick={() => void handleMarkRead(notification.id)}
                      disabled={isMarking}
                      className="shrink-0 font-sans text-xs text-brandGold hover:text-brandGoldHover transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isMarking ? "Marking…" : "Mark as read"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

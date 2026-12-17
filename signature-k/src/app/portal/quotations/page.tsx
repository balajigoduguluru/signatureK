"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Inbox, ShoppingBag } from "lucide-react";
import { listOrders } from "@/lib/api/customer";
import type { Order } from "@/types/database";
import type { OrderStatus } from "@/types/enums";
import {
  ErrorState,
  LoadingState,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
} from "../shared";
import { usePreferences } from "@/components/PreferencesProvider";

const TIMELINE_STAGES: { key: OrderStatus; label: string }[] = [
  { key: "awaiting_design", label: "Requested" },
  { key: "in_design", label: "Design" },
  { key: "review", label: "Review" },
  { key: "approved", label: "Approved" },
  { key: "printing", label: "Printing" },
  { key: "dispatched", label: "Dispatch" },
  { key: "delivered", label: "Delivered" },
];

function stageIndex(status: OrderStatus): number {
  switch (status) {
    case "awaiting_design":
      return 0;
    case "in_design":
      return 1;
    case "review":
    case "revision_requested":
      return 2;
    case "approved":
      return 3;
    case "printing":
    case "quality_check":
      return 4;
    case "dispatched":
      return 5;
    case "delivered":
      return 6;
  }
}

/** Statuses that mean a quotation PDF is still pending. */
function isPendingQuotation(status: OrderStatus): boolean {
  return (
    status === "awaiting_design" ||
    status === "in_design" ||
    status === "review" ||
    status === "revision_requested"
  );
}

function OrderTimeline({ status }: { status: OrderStatus }) {
  const currentIndex = stageIndex(status);
  const fraction = currentIndex / (TIMELINE_STAGES.length - 1);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative min-w-[600px] pt-2 pb-1">
        {/* Base track */}
        <div className="absolute top-1.5 left-1.5 right-1.5 h-0.5 bg-brandBorder rounded-full" />
        {/* Progress track */}
        <div
          className="absolute top-1.5 left-1.5 h-0.5 bg-brandGold rounded-full transition-all duration-500"
          style={{ width: `calc((100% - 12px) * ${fraction})` }}
        />
        <div className="relative flex">
          {TIMELINE_STAGES.map((stage, i) => {
            const reached = i <= currentIndex;
            return (
              <div
                key={stage.key}
                className="flex-1 flex flex-col items-center gap-2"
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 transition-colors ${
                    reached
                      ? "bg-brandGold border-brandGold"
                      : "bg-brandBg border-brandBorder"
                  }`}
                />
                <span
                  className={`font-sans text-[0.65rem] uppercase tracking-wider whitespace-nowrap ${
                    reached ? "text-brandGold" : "text-brandMuted"
                  }`}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function PortalQuotationsPage() {
  const { formatSize, t } = usePreferences();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadQuotations() {
      try {
        const rows = await listOrders();
        setOrders(rows);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load your quotations."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadQuotations();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const list = orders ?? [];
  const pendingCount = list.filter((o) => isPendingQuotation(o.status)).length;

  return (
    <>
      <div className="mb-8">
        <h1 className="font-serif text-3xl md:text-4xl text-brandDark mb-2">
          Quotations
        </h1>
        <p className="font-sans text-brandMuted">
          Every order gets a quotation. PDFs arrive here as soon as the studio
          prepares them.
        </p>
      </div>

      <div className="bg-brandSurface border border-brandBorder rounded-2xl p-6 mb-8 flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandGold shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <p className="font-sans text-sm text-brandMuted">
          Quotation PDFs are prepared by the studio after your order is
          reviewed. You&apos;ll be notified here and by email the moment a PDF
          is ready to download. Until then, the timeline below shows where
          each order stands.
        </p>
      </div>

      {loading ? (
        <LoadingState message="Loading your quotations…" />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : list.length === 0 ? (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandMuted mx-auto mb-4">
            <Inbox className="w-6 h-6" />
          </div>
          <p className="font-sans text-brandMuted mb-4">
            You have no orders yet, so there are no quotations to show.
          </p>
          <Link
            href="/portal/orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            Place your first order
          </Link>
        </div>
      ) : (
        <>
          <p className="font-sans text-sm text-brandMuted mb-6">
            {pendingCount === 0
              ? "All of your orders have been quoted or confirmed."
              : `${pendingCount} order${pendingCount === 1 ? "" : "s"} ${
                  pendingCount === 1 ? "is" : "are"
                } awaiting a quotation PDF.`}
          </p>

          <div className="space-y-6">
            {list.map((order) => {
              const pending = isPendingQuotation(order.status);
              return (
                <div
                  key={order.id}
                  className="bg-brandSurface border border-brandBorder rounded-2xl p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                    <div>
                      <p className="font-serif text-xl text-brandDark">
                        {order.order_code}
                      </p>
                      <p className="font-sans text-sm text-brandMuted capitalize">
                        {order.design_tier} tier · {order.print_collection} ·{" "}
                        {order.finish} · {formatSize(order.size_tier)} · {order.sheet_count}{" "}
                        {t.orders.sheets.toLowerCase()}
                      </p>
                    </div>
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full border font-sans text-xs font-medium ${STATUS_STYLES[order.status]}`}
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                      <span className="font-sans text-xs text-brandMuted">
                        Placed {formatDate(order.created_at)}
                      </span>
                    </div>
                  </div>

                  <OrderTimeline status={order.status} />

                  <div
                    className={`mt-5 border border-dashed rounded-lg px-4 py-3 flex items-center gap-3 ${
                      pending
                        ? "border-brandBorder"
                        : "border-brandGold/40 bg-brandGold/5"
                    }`}
                  >
                    <FileText
                      className={`w-4 h-4 shrink-0 ${
                        pending ? "text-brandMuted" : "text-brandGold"
                      }`}
                    />
                    {pending ? (
                      <p className="font-sans text-xs text-brandMuted">
                        PDF quotation is being prepared by the studio. You&apos;ll
                        be notified here as soon as it&apos;s ready.
                      </p>
                    ) : (
                      <p className="font-sans text-xs text-brandGold">
                        Your order has moved past quotation. The studio will
                        share a downloadable PDF here once available.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

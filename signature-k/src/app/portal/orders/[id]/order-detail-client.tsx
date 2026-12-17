"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, MessageSquare, X } from "lucide-react";
import { requestRevision } from "@/lib/api/customer";
import type { Order } from "@/types/database";
import {
  ErrorState,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
} from "../../shared";
import { usePreferences } from "@/components/PreferencesProvider";

interface OrderDetailClientProps {
  order: Order | null;
  error: string | null;
}

export default function OrderDetailClient({
  order: initialOrder,
  error: initialError,
}: OrderDetailClientProps) {
  const router = useRouter();
  const { formatSize, t } = usePreferences();
  const [updatedOrder, setUpdatedOrder] = useState<Order | null>(null);
  const [revisionMessage, setRevisionMessage] = useState("");
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const [revisionSubmitted, setRevisionSubmitted] = useState(false);

  const order = updatedOrder ?? initialOrder;
  const serverError = initialError;

  const handleRetry = () => {
    router.refresh();
  };

  const revisionsExhausted = order
    ? order.revisions_used >= order.revisions_included
    : false;

  const handleSubmitRevision = async () => {
    if (!order) return;
    if (!revisionMessage.trim()) {
      setRevisionError("Please describe what you would like revised.");
      return;
    }
    setSubmittingRevision(true);
    setRevisionError(null);
    try {
      const updated = await requestRevision(order.id, revisionMessage.trim());
      setUpdatedOrder(updated);
      setRevisionMessage("");
      setRevisionSubmitted(true);
      router.refresh();
    } catch (err) {
      setRevisionError(
        err instanceof Error ? err.message : "Could not submit the revision."
      );
    } finally {
      setSubmittingRevision(false);
    }
  };

  if (serverError || !order) {
    return (
      <ErrorState
        message={serverError ?? "Order not found"}
        onRetry={handleRetry}
      />
    );
  }

  return (
    <div className="min-h-screen bg-brandBg text-brandDark font-sans pt-10 pb-10 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => history.back()}
            className="inline-flex items-center gap-2 text-brandMuted hover:text-brandDark transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{t.orders.backToOrders}</span>
          </button>
        </div>

        <div className="flex items-start gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-brandBg flex items-center justify-center text-brandGold border border-brandBorder shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-3xl text-brandDark mb-1">
              {order.order_code}
            </h1>
            <p className="font-sans text-sm text-brandMuted">
              {t.orders.placedOn} {formatDate(order.created_at)}
            </p>
          </div>
        </div>

        {/* Status + key info */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full border font-sans text-xs font-medium ${STATUS_STYLES[order.status]}`}
          >
            {STATUS_LABELS[order.status]}
          </span>
          <span className="font-sans text-xs text-brandMuted capitalize">
            {order.design_tier} tier
          </span>
          <span className="font-sans text-xs text-brandMuted">
            {order.sheet_count} {t.orders.sheets.toLowerCase()}
          </span>
          {order.designer_name && (
            <span className="font-sans text-xs text-brandMuted">
              Designer: {order.designer_name}
            </span>
          )}
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 mb-8">
          <div>
            <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
              {t.orders.printCollection}
            </dt>
            <dd className="font-sans text-sm text-brandDark capitalize">
              {order.print_collection}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
              {t.orders.finish}
            </dt>
            <dd className="font-sans text-sm text-brandDark capitalize">
              {order.finish}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
              {t.orders.size}
            </dt>
            <dd className="font-sans text-sm text-brandDark">
              {formatSize(order.size_tier)}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
              {t.orders.revisions}
            </dt>
            <dd className="font-sans text-sm text-brandDark">
              {order.revisions_used} of {order.revisions_included} used
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
              {t.orders.photos}
            </dt>
            <dd>
              {order.drive_link ? (
                <>
                  <a
                    href={order.drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-sans text-sm text-brandGold hover:text-brandGoldHover transition-colors"
                  >
                    {t.orders.openDrive}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {!order.drive_access_ok && (
                    <span className="ml-2 font-sans text-xs text-brandMuted">
                      (access not yet confirmed)
                    </span>
                  )}
                </>
              ) : (
                <span className="font-sans text-xs text-brandMuted">
                  Source media removed under 30-day post-delivery retention policy
                </span>
              )}
            </dd>
          </div>
          {order.notes && (
            <div className="sm:col-span-2">
              <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
                {t.orders.notes}
              </dt>
              <dd className="font-sans text-sm text-brandDark whitespace-pre-line">
                {order.notes}
              </dd>
            </div>
          )}
        </dl>

        {/* Revision request */}
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-6">
          <h2 className="font-serif text-xl text-brandDark mb-4">
            {t.orders.requestRevision}
          </h2>
          {revisionsExhausted ? (
            <p className="font-sans text-sm text-brandMuted">
              You have used all {order.revisions_included} included
              revisions. Please contact the studio for more.
            </p>
          ) : (
            <>
              <textarea
                value={revisionMessage}
                onChange={(e) => {
                  setRevisionMessage(e.target.value);
                  setRevisionError(null);
                }}
                rows={3}
                placeholder="Describe what you would like changed on the current proof…"
                className="w-full px-4 py-3 bg-brandBg border border-brandBorder rounded-lg text-base text-brandDark resize-none focus:outline-none focus:border-brandGold focus:ring-2 focus:ring-brandGold/20 mb-3"
              />
              {revisionError && (
                <p className="font-sans text-xs text-red-400 font-medium mb-3">
                  {revisionError}
                </p>
              )}
              {revisionSubmitted && (
                <p className="font-sans text-xs text-brandGold mb-3">
                  Revision request submitted. The studio will get back to you.
                </p>
              )}
              <button
                onClick={() => void handleSubmitRevision()}
                disabled={submittingRevision}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                {submittingRevision ? t.orders.submitting : t.orders.submitRevision}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

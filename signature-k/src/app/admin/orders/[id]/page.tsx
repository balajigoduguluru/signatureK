"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Link2,
  User,
  MessageSquareText,
  RotateCcw,
  Calendar,
  FileText,
  Save,
} from "lucide-react";
import {
  getOrderById,
  updateOrder,
  decideRefund,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_BADGE_CLASSES,
  formatDateTime,
  formatDesignTier,
  type AdminOrder,
  type OrderStatus,
} from "@/lib/api/admin-ops";
import { usePreferences } from "@/components/PreferencesProvider";

const STATUS_OPTIONS: OrderStatus[] = [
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

type ActionMessage = { kind: "success" | "error"; text: string } | null;

interface DetailRow {
  label: string;
  value: string;
}

export default function OrderWorkflowController() {
  const { formatSize, t } = usePreferences();
  const params = useParams();
  const rawId = params.id;
  const orderId = Array.isArray(rawId) ? (rawId[0] ?? "") : (rawId ?? "");

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<ActionMessage>(null);

  const [status, setStatus] = useState<OrderStatus>("awaiting_design");
  const [designerName, setDesignerName] = useState("");
  const [notes, setNotes] = useState("");
  const [refundDecision, setRefundDecision] = useState<"approved" | "rejected">("approved");
  const [refundNote, setRefundNote] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadOrder() {
      try {
        const data = await getOrderById(orderId);
        if (!data) {
          setLoadError("Order not found. It may have been removed.");
          setOrder(null);
          return;
        }
        setOrder(data);
        setStatus(data.status);
        setDesignerName(data.designer_name ?? "");
        setNotes(data.notes ?? "");
        setLoadError(null);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load this order. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    void loadOrder();
  }, [orderId, reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setLoadError(null);
    setMessage(null);
    setReloadKey((k) => k + 1);
  };

  const saveStatus = async () => {
    if (!order) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateOrder(order.id, { status });
      setOrder((prev) => (prev ? { ...prev, ...updated } : updated));
      setStatus(updated.status);
      setMessage({ kind: "success", text: `Order status updated to ${ORDER_STATUS_LABELS[updated.status]}.` });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Failed to update status." });
    } finally {
      setSaving(false);
    }
  };

  const saveDesigner = async () => {
    if (!order) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateOrder(order.id, { designer_name: designerName.trim() });
      setOrder((prev) => (prev ? { ...prev, ...updated } : updated));
      setDesignerName(updated.designer_name ?? "");
      setMessage({ kind: "success", text: "Designer updated." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Failed to update designer." });
    } finally {
      setSaving(false);
    }
  };

  const saveNotes = async () => {
    if (!order) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateOrder(order.id, { notes });
      setOrder((prev) => (prev ? { ...prev, ...updated } : updated));
      setNotes(updated.notes ?? "");
      setMessage({ kind: "success", text: "Notes saved." });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Failed to save notes." });
    } finally {
      setSaving(false);
    }
  };

  const submitRefundDecision = async () => {
    if (!order) return;
    setSaving(true);
    setMessage(null);
    try {
      await decideRefund(order.id, {
        status: refundDecision,
        admin_note: refundNote.trim() || undefined,
      });
      setRefundNote("");
      setMessage({
        kind: "success",
        text: refundDecision === "approved" ? "Refund request approved." : "Refund request rejected.",
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to process the refund request.",
      });
    } finally {
      setSaving(false);
    }
  };

  const clientName = order?.users?.name || order?.users?.email || "Unknown client";

  const detailRows: DetailRow[] = order
    ? [
        { label: t.orders.designTier, value: formatDesignTier(order.design_tier) },
        { label: t.orders.printCollection, value: order.print_collection },
        { label: t.orders.finish, value: order.finish },
        { label: t.orders.size, value: formatSize(order.size_tier) },
        { label: t.orders.sheets, value: String(order.sheet_count) },
        { label: "Photographer", value: clientName },
        { label: "Revisions", value: `${order.revisions_used} used of ${order.revisions_included}` },
        { label: "Drive Access", value: order.drive_access_ok ? "Verified" : "Not verified" },
        { label: "Created", value: formatDateTime(order.created_at) },
        { label: "Last Updated", value: formatDateTime(order.updated_at) },
      ]
    : [];

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1200px] mx-auto pb-32">
      {/* Header */}
      <div className="mb-10">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 font-sans text-xs font-semibold text-brandMuted hover:text-brandGold uppercase tracking-wider mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Pipeline
        </Link>

        {loading ? (
          <div className="flex items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-brandGold" />
            <p className="font-sans text-sm text-brandMuted">Loading order...</p>
          </div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-3 max-w-2xl">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <div>
              <p className="font-sans text-sm">{loadError}</p>
              <Link href="/admin/orders" className="inline-flex items-center gap-1 font-sans text-xs font-medium mt-2 hover:underline">
                Return to orders pipeline
              </Link>
            </div>
          </div>
        ) : order ? (
          <>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h1 className="font-serif text-4xl text-brandDark mb-2">Order {order.order_code}</h1>
                <p className="font-sans text-brandMuted text-sm">Client: {clientName}</p>
              </div>
              <span
                className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-sans font-medium ${
                  ORDER_STATUS_BADGE_CLASSES[order.status] ?? "bg-gray-100 text-gray-700"
                }`}
              >
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>

            {message && (
              <div
                className={`mt-6 rounded-2xl p-4 flex items-start gap-3 border ${
                  message.kind === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {message.kind === "success" ? (
                  <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
                )}
                <p className="font-sans text-sm">{message.text}</p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
              {/* Left column: overview + operational controls */}
              <div className="lg:col-span-2 space-y-6">
                {/* Order Overview */}
                <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-brandBorder flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-brandDark">Order Overview</h2>
                    <button
                      onClick={handleRefresh}
                      disabled={loading}
                      className="inline-flex items-center gap-2 font-sans text-xs font-medium text-brandMuted hover:text-brandGold transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                      Refresh
                    </button>
                  </div>
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                    {detailRows.map((row) => (
                      <div key={row.label}>
                        <p className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-1">
                          {row.label}
                        </p>
                        <p className="font-sans text-sm text-brandDark">{row.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status Control */}
                <div className="bg-white border border-brandBorder rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandDark">
                      <RotateCcw className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-sans text-sm font-bold text-brandDark">Update Status</h3>
                      <p className="font-sans text-xs text-brandMuted">Move the order to the next stage.</p>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as OrderStatus)}
                      className="w-full md:w-56 bg-brandBg border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm outline-none focus:border-brandGold cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {ORDER_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => void saveStatus()}
                      disabled={saving || status === order.status}
                      className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                </div>

                {/* Designer Control */}
                <div className="bg-white border border-brandBorder rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandDark">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-sans text-sm font-bold text-brandDark">Assign Designer</h3>
                      <p className="font-sans text-xs text-brandMuted">Allocate to the internal design team.</p>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <input
                      type="text"
                      placeholder="Designer name"
                      value={designerName}
                      onChange={(e) => setDesignerName(e.target.value)}
                      className="w-full md:w-56 bg-brandBg border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm outline-none focus:border-brandGold"
                    />
                    <button
                      onClick={() => void saveDesigner()}
                      disabled={saving || designerName.trim() === (order.designer_name ?? "")}
                      className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                </div>

                {/* Notes */}
                <div className="bg-white border border-brandBorder rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandDark">
                      <MessageSquareText className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-sans text-sm font-bold text-brandDark">Internal Notes</h3>
                      <p className="font-sans text-xs text-brandMuted">Visible to the admin team only.</p>
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    placeholder="Add internal notes about this order..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-brandBg border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm outline-none focus:border-brandGold resize-y"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={() => void saveNotes()}
                      disabled={saving || notes === (order.notes ?? "")}
                      className="inline-flex items-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      Save Notes
                    </button>
                  </div>
                </div>

                {/* Refund decision */}
                <div className="bg-white border border-brandBorder rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandDark">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-sans text-sm font-bold text-brandDark">Refund Request</h3>
                      <p className="font-sans text-xs text-brandMuted">
                        Approve or reject the pending refund request for this order.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <select
                        value={refundDecision}
                        onChange={(e) => setRefundDecision(e.target.value as "approved" | "rejected")}
                        className="bg-brandBg border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm outline-none focus:border-brandGold cursor-pointer"
                      >
                        <option value="approved">Approve</option>
                        <option value="rejected">Reject</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Admin note (optional)"
                        value={refundNote}
                        onChange={(e) => setRefundNote(e.target.value)}
                        className="flex-1 min-w-[200px] bg-brandBg border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm outline-none focus:border-brandGold"
                      />
                      <button
                        onClick={() => void submitRefundDecision()}
                        disabled={saving}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50 ${
                          refundDecision === "approved"
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-red-600 text-white hover:bg-red-700"
                        }`}
                      >
                        {refundDecision === "approved" ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        {refundDecision === "approved" ? "Approve Refund" : "Reject Refund"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right column: references */}
              <div className="space-y-6">
                <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-brandBorder bg-brandBg/50">
                    <h2 className="font-serif text-2xl text-brandDark">Assets</h2>
                  </div>
                  <div className="p-6 space-y-4">
                    {order.drive_link ? (
                      <a
                        href={order.drive_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 font-sans text-sm text-brandDark hover:text-brandGold transition-colors break-all"
                      >
                        <Link2 className="w-4 h-4 text-brandGold shrink-0" />
                        Google Drive Folder
                      </a>
                    ) : (
                      <p className="font-sans text-sm text-brandMuted">No drive link attached.</p>
                    )}
                    <p className="font-sans text-xs text-brandMuted">
                      {order.drive_access_ok
                        ? "Drive access verified."
                        : "Drive access not yet verified."}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-brandBorder bg-brandBg/50">
                    <h2 className="font-serif text-2xl text-brandDark">Revisions</h2>
                  </div>
                  <div className="p-6">
                    <p className="font-sans text-sm text-brandDark">
                      {order.revisions_used} of {order.revisions_included} used
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-brandBorder bg-brandBg/50">
                    <h2 className="font-serif text-2xl text-brandDark">Timeline</h2>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-brandGold shrink-0" />
                      <div>
                        <p className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted">Created</p>
                        <p className="font-sans text-sm text-brandDark">{formatDateTime(order.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <RefreshCw className="w-4 h-4 text-brandGold shrink-0" />
                      <div>
                        <p className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted">Last Updated</p>
                        <p className="font-sans text-sm text-brandDark">{formatDateTime(order.updated_at)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

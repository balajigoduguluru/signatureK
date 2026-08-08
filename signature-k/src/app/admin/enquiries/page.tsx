"use client";

import React, { useEffect, useState } from "react";
import { Inbox, Loader2, RefreshCw, AlertTriangle, Mail, Phone, ExternalLink } from "lucide-react";
import {
  getEnquiries,
  updateEnquiryStatus,
  formatDateTime,
  type Enquiry,
  type EnquiryStatus,
} from "@/lib/api/admin-ops";

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  converted: "Converted",
  closed: "Closed",
};

const STATUS_BADGE_CLASSES: Record<EnquiryStatus, string> = {
  new: "bg-blue-50 text-blue-700 border border-blue-200",
  contacted: "bg-amber-50 text-amber-700 border border-amber-200",
  converted: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  closed: "bg-gray-100 text-gray-600 border border-gray-200",
};

const STATUS_FILTERS: (EnquiryStatus | "All")[] = ["All", "new", "contacted", "converted", "closed"];

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<EnquiryStatus | "All">("All");
  const [saving, setSaving] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadEnquiries() {
      try {
        const data = await getEnquiries();
        setEnquiries(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load enquiries. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    void loadEnquiries();
  }, [reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const filtered = filter === "All" ? enquiries : enquiries.filter((e) => e.status === filter);
  const selected = enquiries.find((e) => e.id === selectedId) ?? null;

  const changeStatus = async (id: string, status: EnquiryStatus) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateEnquiryStatus(id, status);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? updated : e)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update enquiry status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2">Enquiries Inbox</h1>
          <p className="font-sans text-brandMuted text-sm">Review and follow up on client enquiries.</p>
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

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg transition-colors ${
              filter === f
                ? "bg-brandGold text-brandDark"
                : "bg-brandSurface text-brandMuted hover:text-brandGold"
            }`}
          >
            {f === "All" ? "All" : STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Enquiry list */}
        <div className="lg:col-span-1 bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-brandBorder">
            <h2 className="font-serif text-xl text-brandDark">{filter === "All" ? "All Enquiries" : STATUS_LABELS[filter]}</h2>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {loading ? (
              <div className="p-12 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-brandGold mx-auto" />
              </div>
            ) : filtered.length === 0 ? (
              <p className="p-8 text-center text-brandMuted font-sans text-sm">
                No enquiries for this filter.
              </p>
            ) : (
              filtered.map((enquiry) => (
                <button
                  key={enquiry.id}
                  onClick={() => setSelectedId(enquiry.id)}
                  className={`w-full text-left px-5 py-4 border-b border-brandBorder transition-colors ${
                    selectedId === enquiry.id ? "bg-brandBg/40" : "hover:bg-brandBg/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <p className="font-sans text-sm font-semibold text-brandDark truncate">{enquiry.name}</p>
                    <span
                      className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[0.65rem] font-medium font-sans ${
                        STATUS_BADGE_CLASSES[enquiry.status]
                      }`}
                    >
                      {STATUS_LABELS[enquiry.status]}
                    </span>
                  </div>
                  <p className="font-sans text-xs text-brandMuted truncate">{enquiry.message}</p>
                  <p className="font-sans text-[0.65rem] text-brandMuted/70 mt-1.5">
                    {formatDateTime(enquiry.created_at)} &bull; {enquiry.source}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Enquiry detail */}
        <div className="lg:col-span-2 bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
          {!selected ? (
            <div className="p-16 text-center text-brandMuted font-sans text-sm flex flex-col items-center gap-3">
              <Inbox className="w-10 h-10" />
              Select an enquiry to view its message.
            </div>
          ) : (
            <>
              <div className="p-6 border-b border-brandBorder bg-brandBg/40">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-brandDark mb-1">{selected.name}</h2>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 font-sans text-sm text-brandMuted">
                      {selected.email && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" />
                          {selected.email}
                        </span>
                      )}
                      {selected.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" />
                          {selected.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                        {selected.source}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-brandMuted mt-2">{formatDateTime(selected.created_at)}</p>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium font-sans ${
                      STATUS_BADGE_CLASSES[selected.status]
                    }`}
                  >
                    {STATUS_LABELS[selected.status]}
                  </span>
                </div>
              </div>

              <div className="p-6">
                <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-3">Message</h3>
                <p className="font-sans text-sm text-brandDark leading-relaxed whitespace-pre-wrap mb-8">
                  {selected.message}
                </p>

                <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-3">
                  Update Status
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(STATUS_LABELS) as EnquiryStatus[]).map((status) => {
                    const isCurrent = selected.status === status;
                    return (
                      <button
                        key={status}
                        onClick={() => void changeStatus(selected.id, status)}
                        disabled={saving || isCurrent}
                        className={`px-4 py-2 rounded-lg font-sans text-sm font-medium transition-colors disabled:opacity-50 ${
                          isCurrent
                            ? "bg-brandGold text-brandDark"
                            : "bg-brandSurface border border-brandBorder text-brandDark hover:border-brandGold"
                        }`}
                      >
                        {isCurrent ? "Current" : STATUS_LABELS[status]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

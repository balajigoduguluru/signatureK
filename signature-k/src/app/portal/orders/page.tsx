"use client";

import { useEffect, useState } from "react";
import { ExternalLink, MessageSquare, Plus, X } from "lucide-react";
import {
  createOrder,
  getOrder,
  listOrders,
  requestRevision,
} from "@/lib/api/customer";
import {
  getCollections,
  getFinishes,
  getPricing,
  getSizes,
  type PricingRow,
} from "@/lib/api/pricing";
import type { Order } from "@/types/database";
import { DESIGN_TIER_REVISIONS, type DesignTier } from "@/types/enums";
import {
  ErrorState,
  LoadingState,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
} from "../shared";
import { usePreferences } from "@/components/PreferencesProvider";
import { PreferenceControls } from "@/components/PreferenceControls";

/** Mirrors the server-side Google Drive link rule (see src/lib/utils/validation.ts). */
const DRIVE_LINK_REGEX = /^https:\/\/(drive\.google\.com|docs\.google\.com)\/.*$/;

interface OrderFormState {
  design_tier: string;
  print_collection: string;
  finish: string;
  size_tier: string;
  sheet_count: string;
  drive_link: string;
}

const EMPTY_FORM: OrderFormState = {
  design_tier: "",
  print_collection: "",
  finish: "",
  size_tier: "",
  sheet_count: "",
  drive_link: "",
};

const inputClass =
  "px-4 py-3 bg-brandBg border border-brandBorder rounded-lg text-base text-brandDark transition-colors duration-200 focus:outline-none focus:border-brandGold focus:ring-2 focus:ring-brandGold/20";

function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={htmlFor}
        className="font-sans text-sm font-medium text-brandDark"
      >
        {label}
        {required && <span className="text-brandGold"> *</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="font-sans text-xs text-brandMuted">{hint}</p>
      )}
      {error && (
        <p className="font-sans text-xs text-red-400 font-medium">{error}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New Order form                                                      */
/* ------------------------------------------------------------------ */

function NewOrderForm({ onCreated }: { onCreated: () => void }) {
  const { formatSize, t } = usePreferences();
  const [pricing, setPricing] = useState<PricingRow[] | null>(null);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [form, setForm] = useState<OrderFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await getPricing();
        if (!cancelled) setPricing(rows);
      } catch (err) {
        if (!cancelled) {
          setPricingError(
            err instanceof Error
              ? err.message
              : "Could not load album options from the studio."
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tiers = Object.keys(DESIGN_TIER_REVISIONS) as DesignTier[];
  const pricingPublished = pricing !== null && pricing.length > 0;

  const collections =
    pricing && form.design_tier
      ? getCollections(pricing, form.design_tier)
      : [];
  const finishes =
    pricing && form.design_tier && form.print_collection
      ? getFinishes(pricing, form.design_tier, form.print_collection)
      : [];
  const sizes =
    pricing && form.design_tier && form.print_collection && form.finish
      ? getSizes(
          pricing,
          form.design_tier,
          form.print_collection,
          form.finish
        )
      : [];

  const updateField =
    (field: keyof OrderFormState) =>
    (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
      const value = e.target.value;
      setForm((prev) => {
        const next = { ...prev, [field]: value };
        if (field === "design_tier") {
          next.print_collection = "";
          next.finish = "";
          next.size_tier = "";
        } else if (field === "print_collection") {
          next.finish = "";
          next.size_tier = "";
        } else if (field === "finish") {
          next.size_tier = "";
        }
        return next;
      });
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors: Record<string, string> = {};
    if (!form.design_tier) errors.design_tier = "Please choose a design tier.";
    if (!form.print_collection) {
      errors.print_collection = pricingPublished
        ? "Please choose a print collection."
        : "Required.";
    }
    if (!form.finish) {
      errors.finish = pricingPublished ? "Please choose a finish." : "Required.";
    }
    if (!form.size_tier) {
      errors.size_tier = pricingPublished ? "Please choose a size." : "Required.";
    }
    const sheetCount = Number(form.sheet_count);
    if (!form.sheet_count || !/^\d+$/.test(form.sheet_count) || sheetCount < 1) {
      errors.sheet_count = "Enter the number of sheets (must be a positive number).";
    }
    if (!form.drive_link.trim()) {
      errors.drive_link = "Paste the Google Drive link to your photos.";
    } else if (!DRIVE_LINK_REGEX.test(form.drive_link.trim())) {
      errors.drive_link =
        "Must be a valid Google Drive or Google Docs link (https://drive.google.com/…).";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await createOrder({
        design_tier: form.design_tier as DesignTier,
        print_collection: form.print_collection.trim(),
        finish: form.finish.trim(),
        size_tier: form.size_tier.trim(),
        sheet_count: sheetCount,
        drive_link: form.drive_link.trim(),
      });
      setCreatedOrder(created);
      setForm(EMPTY_FORM);
      onCreated();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not place the order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-brandSurface border border-brandBorder rounded-2xl p-6 md:p-8 mb-10">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-brandBg flex items-center justify-center text-brandGold border border-brandBorder shrink-0">
          <Plus className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-serif text-2xl text-brandDark">{t.orders.newOrder}</h2>
          <p className="font-sans text-sm text-brandMuted">
            {t.orders.newOrderSubtitle}
          </p>
        </div>
      </div>

      {createdOrder && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-brandGold/40 bg-brandGold/10 text-brandDark font-sans text-sm">
          Order <span className="text-brandGold font-semibold">{createdOrder.order_code}</span>{" "}
          placed successfully. The studio will be in touch with your quotation.
        </div>
      )}

      {pricingError && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-brandBorder bg-brandBg text-brandMuted font-sans text-sm">
          {pricingError}
        </div>
      )}

      {!pricingPublished && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-brandBorder bg-brandBg text-brandMuted font-sans text-sm">
          Album options (collection, finish, size) come from the studio&apos;s
          pricing catalogue, which has not been published yet. Please contact the
          studio to configure your album.
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          label={t.orders.designTier}
          htmlFor="design_tier"
          required
          hint="Includes revisions as shown in brackets."
          error={fieldErrors.design_tier}
        >
          <select
            id="design_tier"
            value={form.design_tier}
            onChange={updateField("design_tier")}
            className={`${inputClass} capitalize`}
          >
            <option value="">Choose a design tier</option>
            {tiers.map((tier) => (
              <option key={tier} value={tier}>
                {tier} ({DESIGN_TIER_REVISIONS[tier]} revisions)
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label={t.orders.printCollection}
          htmlFor="print_collection"
          required
          error={fieldErrors.print_collection}
        >
          {pricing === null ? (
            <select disabled className={`${inputClass} opacity-60`}>
              <option>Loading album options…</option>
            </select>
          ) : (
            <select
              id="print_collection"
              value={form.print_collection}
              onChange={updateField("print_collection")}
              disabled={!pricingPublished || !form.design_tier}
              className={`${inputClass} capitalize`}
            >
              <option value="">
                {pricingPublished ? "Choose a collection" : "No options published"}
              </option>
              {collections.map((collection) => (
                <option key={collection} value={collection}>
                  {collection}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField label={t.orders.finish} htmlFor="finish" required error={fieldErrors.finish}>
          <select
            id="finish"
            value={form.finish}
            onChange={updateField("finish")}
            disabled={!pricingPublished || !form.print_collection}
            className={`${inputClass} capitalize`}
          >
            <option value="">
              {pricingPublished ? "Choose a finish" : "No options published"}
            </option>
            {finishes.map((finish) => (
              <option key={finish} value={finish}>
                {finish}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t.orders.size} htmlFor="size_tier" required error={fieldErrors.size_tier}>
          <select
            id="size_tier"
            value={form.size_tier}
            onChange={updateField("size_tier")}
            disabled={!pricingPublished || !form.finish}
            className={inputClass}
          >
            <option value="">
              {pricingPublished ? "Choose a size" : "No options published"}
            </option>
            {sizes.map((size) => (
              <option key={size} value={size}>
                {formatSize(size)}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Number of sheets"
          htmlFor="sheet_count"
          required
          error={fieldErrors.sheet_count}
        >
          <input
            id="sheet_count"
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="e.g. 24"
            value={form.sheet_count}
            onChange={updateField("sheet_count")}
            className={inputClass}
          />
        </FormField>

        <FormField
          label="Google Drive link"
          htmlFor="drive_link"
          required
          hint="Share the album folder (or a photos subfolder) via Google Drive."
          error={fieldErrors.drive_link}
        >
          <input
            id="drive_link"
            type="url"
            placeholder="https://drive.google.com/drive/folders/…"
            value={form.drive_link}
            onChange={updateField("drive_link")}
            className={inputClass}
          />
        </FormField>

        {submitError && (
          <p className="md:col-span-2 font-sans text-sm text-red-400 font-medium">
            {submitError}
          </p>
        )}

        <div className="md:col-span-2 flex items-center gap-4">
          <button
            type="submit"
            disabled={submitting || !pricingPublished}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? t.orders.placingOrder : t.orders.placeOrder}
          </button>
          {!pricingPublished && (
            <span className="font-sans text-xs text-brandMuted">
              Submitting is disabled until the pricing catalogue is published.
            </span>
          )}
        </div>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Order detail modal                                                  */
/* ------------------------------------------------------------------ */

function OrderDetailModal({
  orderId,
  onClose,
  onRevisionSubmitted,
}: {
  orderId: string;
  onClose: () => void;
  onRevisionSubmitted: () => void;
}) {
  const { formatSize, t } = usePreferences();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revisionMessage, setRevisionMessage] = useState("");
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const [revisionSubmitted, setRevisionSubmitted] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadOrder() {
      try {
        const fetched = await getOrder(orderId);
        setOrder(fetched);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load this order's details."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadOrder();
  }, [orderId, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [onClose]);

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
      const updated = await requestRevision(orderId, revisionMessage.trim());
      setOrder(updated);
      setRevisionMessage("");
      setRevisionSubmitted(true);
      onRevisionSubmitted();
    } catch (err) {
      setRevisionError(
        err instanceof Error ? err.message : "Could not submit the revision."
      );
    } finally {
      setSubmittingRevision(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-brandSurface border border-brandBorder rounded-2xl shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Order details"
      >
        <div className="sticky top-0 bg-brandSurface px-6 py-5 border-b border-brandBorder flex items-center justify-between">
          <h2 className="font-serif text-2xl text-brandDark">
            {order ? order.order_code : t.orders.orderDetails}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-brandBg text-brandMuted hover:text-brandDark transition-colors cursor-pointer"
            aria-label="Close order details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 rounded-full border-2 border-brandBorder border-t-brandGold animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center py-10">
              <p className="font-sans text-brandMuted mb-4">{error}</p>
              <button
                onClick={handleRetry}
                className="px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : order ? (
            <>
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
                  {t.orders.placedOn} {formatDate(order.created_at)}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 mb-6">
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
                  <dd className="font-sans text-sm text-brandDark">{formatSize(order.size_tier)}</dd>
                </div>
                <div>
                  <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
                    {t.orders.sheets}
                  </dt>
                  <dd className="font-sans text-sm text-brandDark">{order.sheet_count}</dd>
                </div>
                <div>
                  <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
                    {t.orders.revisions}
                  </dt>
                  <dd className="font-sans text-sm text-brandDark">
                    {order.revisions_used} of {order.revisions_included} used
                  </dd>
                </div>
                {order.designer_name && (
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wider text-brandMuted mb-1">
                      Designer
                    </dt>
                    <dd className="font-sans text-sm text-brandDark">
                      {order.designer_name}
                    </dd>
                  </div>
                )}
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
              <div className="border-t border-brandBorder pt-6">
                <h3 className="font-serif text-lg text-brandDark mb-2">
                  {t.orders.requestRevision}
                </h3>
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
                        Revision request submitted. The studio will get back to
                        you.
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
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function PortalOrdersPage() {
  const { formatSize, t } = usePreferences();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadOrders() {
      try {
        const rows = await listOrders();
        setOrders(rows);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load your orders."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadOrders();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleOrderCreated = () => {
    setReloadKey((k) => k + 1);
  };

  const list = orders ?? [];

  return (
    <>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl text-brandDark mb-2">
            {t.orders.myOrders}
          </h1>
          <p className="font-sans text-brandMuted">
            {t.orders.myOrdersSubtitle}
          </p>
        </div>
        <PreferenceControls compact />
      </div>

      <NewOrderForm onCreated={handleOrderCreated} />

      {loading ? (
        <LoadingState message="Loading your orders…" />
      ) : error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : list.length === 0 ? (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
          <p className="font-sans text-brandMuted">
            You haven&apos;t placed any orders yet. Use the form above to
            start your first album.
          </p>
        </div>
      ) : (
        <div className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-brandBorder">
            <h2 className="font-serif text-xl text-brandDark">
              {t.orders.orderHistory}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-brandBorder">
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    Order
                  </th>
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    {t.orders.placedOn}
                  </th>
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    {t.orders.sheets}
                  </th>
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    {t.orders.revisions}
                  </th>
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    {t.orders.status}
                  </th>
                  <th className="px-6 py-3 font-sans text-xs font-semibold uppercase tracking-wider text-brandMuted">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-brandBorder last:border-0 hover:bg-brandBg/60 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <p className="font-sans text-sm text-brandDark">
                        {order.order_code}
                      </p>
                      <p className="font-sans text-xs text-brandMuted capitalize">
                        {order.design_tier} · {order.finish} · {formatSize(order.size_tier)}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-sans text-sm text-brandMuted">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-6 py-4 font-sans text-sm text-brandMuted">
                      {order.sheet_count}
                    </td>
                    <td className="px-6 py-4 font-sans text-sm text-brandMuted">
                      {order.revisions_used}/{order.revisions_included}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-[2px] border font-sans text-xs font-medium ${STATUS_STYLES[order.status]}`}
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedId(order.id)}
                        className="font-sans text-sm text-brandGold hover:text-brandGoldHover transition-colors cursor-pointer"
                      >
                        {t.orders.viewDetails}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedId && (
        <OrderDetailModal
          orderId={selectedId}
          onClose={() => setSelectedId(null)}
          onRevisionSubmitted={handleOrderCreated}
        />
      )}
    </>
  );
}

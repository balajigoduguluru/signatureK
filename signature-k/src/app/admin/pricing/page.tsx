"use client";

import React, { useEffect, useState } from "react";
import { Plus, Loader2, AlertTriangle, Pencil, Trash2, Tag, X, CircleDollarSign } from "lucide-react";
import {
  listPricing,
  createPricing,
  updatePricing,
  removePricing,
  type PricingRow,
} from "@/lib/api/admin";
import { usePreferences } from "@/components/PreferencesProvider";
import { PreferenceControls } from "@/components/PreferenceControls";

const TIERS = ["basic", "standard", "premium"] as const;

interface PricingFormState {
  tier: string;
  collection: string;
  finish: string;
  size: string;
  rate: string;
}

const EMPTY_FORM: PricingFormState = {
  tier: "basic",
  collection: "",
  finish: "",
  size: "",
  rate: "",
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block font-sans text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
      {children}
    </label>
  );
}

export default function AdminPricingPage() {
  const { formatPrice, formatSize } = usePreferences();
  const [rows, setRows] = useState<PricingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PricingFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRate, setEditingRate] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await listPricing();
        if (!cancelled) {
          setRows(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load pricing.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(form.rate);
    if (!form.collection.trim() || !form.finish.trim() || !form.size.trim()) {
      setFormError("Please fill in collection, finish, and size.");
      return;
    }
    if (!Number.isFinite(rate) || rate < 0) {
      setFormError("Rate must be a number of 0 or more.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createPricing({
        tier: form.tier,
        collection: form.collection.trim(),
        finish: form.finish.trim(),
        size: form.size.trim(),
        rate,
        is_active: true,
      });
      setForm(EMPTY_FORM);
      setShowAdd(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to add pricing row.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (row: PricingRow) => {
    setEditingId(row.id);
    setEditingRate(String(row.rate));
    setError(null);
  };

  const saveRate = async (row: PricingRow) => {
    const rate = Number(editingRate);
    if (!Number.isFinite(rate) || rate < 0) {
      setError("Rate must be a number of 0 or more.");
      return;
    }
    setSaving(true);
    try {
      await updatePricing(row.id, { rate });
      setEditingId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update rate.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: PricingRow) => {
    if (
      !window.confirm(
        `Delete this pricing row (${row.tier} / ${row.collection} / ${row.finish} / ${row.size})?`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      await removePricing(row.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete pricing row.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full bg-white border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-brandGold focus:ring-[3px] focus:ring-brandGold/20 transition-colors";

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2 flex items-center gap-3">
            <Tag className="w-8 h-8 text-brandGold" />
            Pricing Matrix
          </h1>
          <p className="font-sans text-brandMuted text-sm">
            Manage the tier × collection × finish × size rate grid shown to clients.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PreferenceControls compact />
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover rounded-lg px-4 py-2.5 font-sans text-sm font-semibold transition-colors"
          >
            {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showAdd ? "Cancel" : "Add Row"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load pricing.</p>
            <p className="text-red-600 mt-0.5">{error}</p>
            <button
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-2 text-red-700 font-semibold underline hover:text-red-800"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-brandBorder rounded-2xl shadow-sm p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl text-zinc-900">New Pricing Row</h2>
            <CircleDollarSign className="w-5 h-5 text-brandGold" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <FieldLabel>Tier</FieldLabel>
              <select
                value={form.tier}
                onChange={(e) => setForm({ ...form, tier: e.target.value })}
                className={inputClass}
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Collection</FieldLabel>
              <input
                value={form.collection}
                onChange={(e) => setForm({ ...form, collection: e.target.value })}
                placeholder="e.g. Signature"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Finish</FieldLabel>
              <input
                value={form.finish}
                onChange={(e) => setForm({ ...form, finish: e.target.value })}
                placeholder="e.g. Matte"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Size</FieldLabel>
              <input
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                placeholder="e.g. 12×12"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Rate (₹ / sheet)</FieldLabel>
              <input
                type="number"
                min="0"
                step="any"
                value={form.rate}
                onChange={(e) => setForm({ ...form, rate: e.target.value })}
                placeholder="e.g. 450"
                className={inputClass}
              />
            </div>
          </div>
          {formError && (
            <p className="mt-4 font-sans text-sm text-red-600 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> {formError}
            </p>
          )}
          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover disabled:opacity-60 disabled:cursor-not-allowed rounded-lg px-5 py-2.5 font-sans text-sm font-semibold transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Add Row
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Tier</th>
                <th className="p-4 font-medium">Collection</th>
                <th className="p-4 font-medium">Finish</th>
                <th className="p-4 font-medium">Size</th>
                <th className="p-4 font-medium">Rate</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 pr-6 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center">
                    <Tag className="w-8 h-8 text-brandMuted/50 mx-auto mb-3" />
                    <p className="font-serif text-xl text-zinc-900 mb-1">No pricing rows yet</p>
                    <p className="font-sans text-sm text-zinc-500">
                      Add your first tier / collection / finish / size rate row to get started.
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-brandBorder last:border-0 hover:bg-brandBg/30 transition-colors"
                  >
                    <td className="p-4 pl-6">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans bg-brandBg text-zinc-100 border border-brandBorder capitalize">
                        {row.tier}
                      </span>
                    </td>
                    <td className="p-4 font-sans text-sm text-zinc-900 font-medium">
                      {row.collection}
                    </td>
                    <td className="p-4 font-sans text-sm text-zinc-700">{row.finish}</td>
                    <td className="p-4 font-sans text-sm text-zinc-700">{formatSize(row.size)}</td>
                    <td className="p-4 font-sans text-sm text-zinc-900 font-semibold">
                      {editingId === row.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            autoFocus
                            type="number"
                            min="0"
                            step="any"
                            value={editingRate}
                            onChange={(e) => setEditingRate(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveRate(row);
                              if (e.key === "Escape") setEditingId(null);
                            }}
                            className="w-28 bg-white border border-brandBorder rounded-md px-2 py-1 font-sans text-sm text-zinc-900 outline-none focus:border-brandGold"
                          />
                          <button
                            onClick={() => saveRate(row)}
                            disabled={saving}
                            className="text-brandGold font-sans text-xs font-semibold hover:underline disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-zinc-500 font-sans text-xs hover:underline"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        formatPrice(row.rate)
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-sans ${
                          row.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {row.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-4 pr-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => startEdit(row)}
                          title="Edit rate"
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          disabled={saving}
                          title="Delete row"
                          className="p-2 text-zinc-500 hover:text-red-500 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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

"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Plus,
  Loader2,
  Pencil,
  Trash2,
  X,
  HelpCircle,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import {
  listFaqs,
  createFaq,
  updateFaq,
  removeFaq,
  type FaqItem,
  type FaqInput,
} from "@/lib/api/admin";

interface FaqFormState {
  question: string;
  answer: string;
  display_order: string;
  is_published: boolean;
}

const EMPTY_FORM: FaqFormState = {
  question: "",
  answer: "",
  display_order: "",
  is_published: true,
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block font-sans text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
      {children}
    </label>
  );
}

interface FaqFilters {
  search: string;
  status: "all" | "published" | "hidden";
  sort: "order" | "alpha";
}

const DEFAULT_FAQ_FILTERS: FaqFilters = {
  search: "",
  status: "all",
  sort: "order",
};

export default function AdminFaqPage() {
  const [items, setItems] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FaqFormState>(EMPTY_FORM);

  const [filters, setFilters] = useState<FaqFilters>(DEFAULT_FAQ_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<FaqFilters>(
    "sk-cms-faq-presets"
  );

  useEffect(() => {
    async function load() {
      try {
        const data = await listFaqs();
        setItems(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load FAQs.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const startEdit = (item: FaqItem) => {
    setEditingId(item.id);
    setForm({
      question: item.question,
      answer: item.answer,
      display_order: item.display_order?.toString() ?? "",
      is_published: item.is_published,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: FaqInput = {
        question: form.question.trim(),
        answer: form.answer.trim(),
        display_order: form.display_order ? Number(form.display_order) : null,
        is_published: form.is_published,
      };
      if (editingId) {
        const updated = await updateFaq(editingId, payload);
        setItems(items.map((it) => (it.id === editingId ? updated : it)));
      } else {
        const created = await createFaq(payload);
        setItems([...items, created]);
      }
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save FAQ.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item: FaqItem) => {
    try {
      const updated = await updateFaq(item.id, { is_published: !item.is_published });
      setItems(items.map((it) => (it.id === item.id ? updated : it)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update FAQ.");
    }
  };

  const handleDelete = async (item: FaqItem) => {
    if (!window.confirm(`Delete "${item.question}"?`)) return;
    try {
      await removeFaq(item.id);
      setItems(items.filter((it) => it.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete FAQ.");
    }
  };

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesSearch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query);
      const matchesStatus =
        filters.status === "all" ||
        (filters.status === "published" ? item.is_published : !item.is_published);
      return matchesSearch && matchesStatus;
    });

    if (filters.sort === "alpha") {
      return [...list].sort((a, b) => a.question.localeCompare(b.question));
    }
    return [...list].sort(
      (a, b) => (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER)
    );
  }, [items, debouncedSearch, filters.status, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" || filters.status !== "all" || filters.sort !== "order";

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-4xl text-brandDark mb-2">FAQ</h1>
          <p className="font-sans text-brandMuted text-sm">Manage questions and answers shown on the public site.</p>
        </div>
        {!showForm && (
          <button
            onClick={startCreate}
            className="inline-flex items-center gap-2 bg-brandDark text-brandSurface px-4 py-2.5 rounded-lg font-sans text-sm font-semibold hover:bg-brandGold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add FAQ
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-sans mb-6">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-brandBorder rounded-2xl p-6 mb-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-zinc-900">
              {editingId ? "Edit FAQ" : "New FAQ"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <FieldLabel>Question *</FieldLabel>
            <input
              required
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              className="w-full border border-zinc-200 rounded-lg px-4 py-2.5 text-sm font-sans text-zinc-900 focus:outline-none focus:border-brandGold"
            />
          </div>

          <div>
            <FieldLabel>Answer *</FieldLabel>
            <textarea
              required
              rows={4}
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              className="w-full border border-zinc-200 rounded-lg px-4 py-2.5 text-sm font-sans text-zinc-900 focus:outline-none focus:border-brandGold resize-none"
            />
          </div>

          <div>
            <FieldLabel>Display Order (optional)</FieldLabel>
            <input
              type="number"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: e.target.value })}
              className="w-full border border-zinc-200 rounded-lg px-4 py-2.5 text-sm font-sans text-zinc-900 focus:outline-none focus:border-brandGold"
              placeholder="e.g. 1"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-sans text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              className="accent-brandGold"
            />
            Published
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-brandDark text-brandSurface px-5 py-2.5 rounded-lg font-sans text-sm font-semibold hover:bg-brandGold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingId ? "Save Changes" : "Add FAQ"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-lg border border-zinc-200 font-sans text-sm text-zinc-600 hover:border-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm p-4 mb-6 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-1/2">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search FAQs"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search questions and answers..."
              className="w-full bg-zinc-50 border border-brandBorder rounded-lg pl-9 pr-8 py-2 font-sans text-sm text-zinc-900 outline-none focus:border-brandGold"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, search: "" }))}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap w-full md:w-auto gap-2.5">
            <select
              aria-label="Filter FAQs by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as FaqFilters["status"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Status: All</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
            </select>

            <select
              aria-label="Sort FAQs"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as FaqFilters["sort"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="order">Display Order</option>
              <option value="alpha">Question A → Z</option>
            </select>
          </div>
        </div>

        <FilterPresetsBar
          presets={presets}
          onSavePreset={(name) => savePreset(name, filters)}
          onApplyPreset={(saved) => setFilters(saved)}
          onDeletePreset={deletePreset}
          onClearAll={() => setFilters(DEFAULT_FAQ_FILTERS)}
          hasActiveFilters={hasActiveFilters}
          tone="light"
        />
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white border border-brandBorder rounded-2xl">
          <HelpCircle className="w-10 h-10 text-zinc-300 mx-auto mb-4" />
          <p className="font-sans text-zinc-500">
            {items.length === 0
              ? "No FAQs yet. Add your first question above."
              : "No FAQs match your active filters."}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-brandBorder rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 text-zinc-500 font-sans text-xs uppercase tracking-wider border-b border-zinc-100">
                <th className="p-4 pl-6 font-medium">Question</th>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 pr-6 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id} className="border-b border-zinc-100 hover:bg-zinc-50/60 transition-colors">
                  <td className="p-4 pl-6">
                    <p className="font-sans text-sm font-medium text-zinc-900">{item.question}</p>
                  </td>
                  <td className="p-4 font-sans text-sm text-zinc-500">{item.display_order ?? "—"}</td>
                  <td className="p-4">
                    <button
                      onClick={() => togglePublish(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium font-sans cursor-pointer transition-colors"
                      title="Toggle published"
                    >
                      {item.is_published ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                          <Eye className="w-3 h-3" /> Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-zinc-100 text-zinc-500 px-2.5 py-1 rounded-full">
                          <EyeOff className="w-3 h-3" /> Hidden
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="p-4 pr-6 text-right">
                    <button onClick={() => startEdit(item)} className="text-zinc-400 hover:text-brandGold p-1 cursor-pointer" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(item)} className="text-zinc-400 hover:text-red-500 p-1 ml-2 cursor-pointer" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

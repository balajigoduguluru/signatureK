"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Plus,
  Loader2,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  MessageSquare,
  Star,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import {
  listTestimonials,
  createTestimonial,
  updateTestimonial,
  removeTestimonial,
  type Testimonial,
  type TestimonialInput,
} from "@/lib/api/admin";

interface TestimonialFormState {
  name: string;
  role: string;
  content: string;
  rating: string;
  avatar_url: string;
  is_published: boolean;
}

const EMPTY_FORM: TestimonialFormState = {
  name: "",
  role: "",
  content: "",
  rating: "5",
  avatar_url: "",
  is_published: true,
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block font-sans text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
      {children}
    </label>
  );
}

const inputClass =
  "w-full bg-white border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-brandGold focus:ring-[3px] focus:ring-brandGold/20 transition-colors";

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${
            i < rating ? "text-brandGold fill-brandGold" : "text-zinc-300"
          }`}
        />
      ))}
    </span>
  );
}

interface TestimonialsFilters {
  search: string;
  status: "all" | "published" | "hidden";
  minRating: "all" | "5" | "4" | "3";
  sort: "highest" | "lowest" | "name";
}

const DEFAULT_TESTIMONIAL_FILTERS: TestimonialsFilters = {
  search: "",
  status: "all",
  minRating: "all",
  sort: "highest",
};

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<TestimonialsFilters>(DEFAULT_TESTIMONIAL_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<TestimonialsFilters>(
    "sk-cms-testimonials-presets"
  );

  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<TestimonialFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await listTestimonials();
        if (!cancelled) {
          setItems(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load testimonials.");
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

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditing(null);
    setShowForm(false);
  };

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (item: Testimonial) => {
    setForm({
      name: item.name,
      role: item.role ?? "",
      content: item.content,
      rating: String(item.rating),
      avatar_url: item.avatar_url ?? "",
      is_published: item.is_published,
    });
    setFormError(null);
    setEditing(item);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rating = Number(form.rating);
    if (!form.name.trim() || !form.content.trim()) {
      setFormError("Name and testimonial content are required.");
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setFormError("Rating must be a whole number between 1 and 5.");
      return;
    }
    const payload: TestimonialInput = {
      name: form.name.trim(),
      role: form.role.trim() ? form.role.trim() : null,
      content: form.content.trim(),
      rating,
      avatar_url: form.avatar_url.trim() ? form.avatar_url.trim() : null,
      is_published: form.is_published,
    };
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updateTestimonial(editing.id, payload);
      } else {
        await createTestimonial(payload);
      }
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save testimonial.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item: Testimonial) => {
    setSaving(true);
    try {
      await updateTestimonial(item.id, { is_published: !item.is_published });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update publication status.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Testimonial) => {
    if (!window.confirm(`Delete the testimonial from "${item.name}"?`)) return;
    setSaving(true);
    try {
      await removeTestimonial(item.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete testimonial.");
    } finally {
      setSaving(false);
    }
  };

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.role ?? "").toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query);
      const matchesStatus =
        filters.status === "all" ||
        (filters.status === "published" ? item.is_published : !item.is_published);
      const matchesRating =
        filters.minRating === "all" || item.rating >= Number(filters.minRating);
      return matchesSearch && matchesStatus && matchesRating;
    });

    if (filters.sort === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (filters.sort === "lowest") {
      return [...list].sort((a, b) => a.rating - b.rating);
    }
    return [...list].sort((a, b) => b.rating - a.rating);
  }, [items, debouncedSearch, filters.status, filters.minRating, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "all" ||
    filters.minRating !== "all" ||
    filters.sort !== "highest";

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
            <MessageSquare className="w-8 h-8 text-brandGold" />
            Testimonials
          </h1>
          <p className="font-sans text-brandMuted text-sm">
            Curate the client reviews shown as social proof across the site.
          </p>
        </div>
        <button
          onClick={showForm ? resetForm : openAdd}
          className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover rounded-lg px-4 py-2.5 font-sans text-sm font-semibold transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Testimonial"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load testimonials.</p>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-brandBorder rounded-2xl shadow-sm p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl text-zinc-900">
              {editing ? `Edit testimonial from "${editing.name}"` : "New Testimonial"}
            </h2>
            <span className="text-xs font-sans font-bold uppercase tracking-wider text-brandMuted">
              {editing ? "Editing" : "Creating"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <FieldLabel>Name *</FieldLabel>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Priya Sharma"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Role</FieldLabel>
              <input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="e.g. Wedding Photographer"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Testimonial *</FieldLabel>
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="What did this client say about working with Signature K?"
                rows={4}
                className={`${inputClass} resize-y`}
              />
            </div>
            <div>
              <FieldLabel>Rating (1–5) *</FieldLabel>
              <select
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className={inputClass}
              >
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} {r === 1 ? "star" : "stars"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Avatar URL</FieldLabel>
              <input
                value={form.avatar_url}
                onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                placeholder="https://…/avatar.jpg"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5">
            <label className="flex items-center gap-2.5 cursor-pointer font-sans text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                className="w-4 h-4 accent-[#C9A86A]"
              />
              Publish on the public site
            </label>
          </div>

          {formError && (
            <p className="mt-4 font-sans text-sm text-red-600 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> {formError}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="bg-white border border-brandBorder text-zinc-700 hover:border-brandGold rounded-lg px-5 py-2.5 font-sans text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover disabled:opacity-60 disabled:cursor-not-allowed rounded-lg px-5 py-2.5 font-sans text-sm font-semibold transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editing ? "Save Changes" : "Add Testimonial"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm p-4 mb-6 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-1/3">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search testimonials"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search client, role, or quote..."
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
              aria-label="Filter testimonials by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as TestimonialsFilters["status"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Status: All</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
            </select>

            <select
              aria-label="Filter testimonials by minimum rating"
              value={filters.minRating}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minRating: e.target.value as TestimonialsFilters["minRating"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Rating: All</option>
              <option value="5">5 Stars Only</option>
              <option value="4">4+ Stars</option>
              <option value="3">3+ Stars</option>
            </select>

            <select
              aria-label="Sort testimonials"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as TestimonialsFilters["sort"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
              <option value="name">Client Name A → Z</option>
            </select>
          </div>
        </div>

        <FilterPresetsBar
          presets={presets}
          onSavePreset={(name) => savePreset(name, filters)}
          onApplyPreset={(saved) => setFilters(saved)}
          onDeletePreset={deletePreset}
          onClearAll={() => setFilters(DEFAULT_TESTIMONIAL_FILTERS)}
          hasActiveFilters={hasActiveFilters}
          tone="light"
        />
      </div>

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Client</th>
                <th className="p-4 font-medium">Rating</th>
                <th className="p-4 font-medium">Testimonial</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 pr-6 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <MessageSquare className="w-8 h-8 text-brandMuted/50 mx-auto mb-3" />
                    <p className="font-serif text-xl text-zinc-900 mb-1">
                      {items.length === 0 ? "No testimonials yet" : "No matching testimonials"}
                    </p>
                    <p className="font-sans text-sm text-zinc-500">
                      {items.length === 0
                        ? "Add the first client review to get started."
                        : "Try clearing or adjusting your active filters."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-brandBorder last:border-0 hover:bg-brandBg/30 transition-colors"
                  >
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-full bg-brandBg bg-cover bg-center border border-brandBorder shrink-0"
                          style={
                            item.avatar_url
                              ? { backgroundImage: `url(${item.avatar_url})` }
                              : undefined
                          }
                        >
                          {!item.avatar_url && (
                            <div className="w-full h-full flex items-center justify-center font-sans text-xs font-bold text-brandMuted">
                              {item.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-sans text-sm text-zinc-900 font-semibold truncate">
                            {item.name}
                          </p>
                          {item.role && (
                            <p className="font-sans text-xs text-zinc-500 truncate">{item.role}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <RatingStars rating={item.rating} />
                    </td>
                    <td className="p-4">
                      <p className="font-sans text-sm text-zinc-700 max-w-md truncate">
                        {item.content}
                      </p>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.is_published ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {item.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {item.is_published ? "Published" : "Hidden"}
                      </span>
                    </td>
                    <td className="p-4 pr-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => togglePublish(item)}
                          disabled={saving}
                          title={item.is_published ? "Hide" : "Publish"}
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors disabled:opacity-50"
                        >
                          {item.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => openEdit(item)}
                          title="Edit testimonial"
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={saving}
                          title="Delete testimonial"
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

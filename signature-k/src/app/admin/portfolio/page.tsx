"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Plus,
  Loader2,
  AlertTriangle,
  Pencil,
  Trash2,
  Image as ImageIcon,
  X,
  FolderKanban,
  Star,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import {
  listPortfolio,
  createPortfolio,
  updatePortfolio,
  removePortfolio,
  type PortfolioItem,
  type PortfolioInput,
} from "@/lib/api/admin";

interface PortfolioFormState {
  title: string;
  category: string;
  description: string;
  image_url: string;
  display_order: string;
  is_featured: boolean;
  is_public: boolean;
}

const EMPTY_FORM: PortfolioFormState = {
  title: "",
  category: "",
  description: "",
  image_url: "",
  display_order: "",
  is_featured: false,
  is_public: true,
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

function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <div
      className="w-24 h-16 rounded-lg bg-brandBg bg-cover bg-center border border-brandBorder shrink-0"
      style={src ? { backgroundImage: `url(${src})` } : undefined}
      role="img"
      aria-label={alt}
    >
      {!src && (
        <div className="w-full h-full flex items-center justify-center text-brandMuted">
          <ImageIcon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}

interface AdminPortfolioFilters {
  search: string;
  category: string;
  featured: "all" | "featured" | "standard";
  visibility: "all" | "public" | "private";
  sort: "order" | "title-asc" | "title-desc";
}

const DEFAULT_ADMIN_PORTFOLIO_FILTERS: AdminPortfolioFilters = {
  search: "",
  category: "all",
  featured: "all",
  visibility: "all",
  sort: "order",
};

export default function AdminPortfolioPage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AdminPortfolioFilters>(DEFAULT_ADMIN_PORTFOLIO_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<AdminPortfolioFilters>(
    "sk-admin-portfolio-presets"
  );

  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PortfolioFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await listPortfolio();
        if (!cancelled) {
          setItems(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load portfolio.");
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

  const openEdit = (item: PortfolioItem) => {
    setForm({
      title: item.title,
      category: item.category,
      description: item.description ?? "",
      image_url: item.image_url,
      display_order: item.display_order === null ? "" : String(item.display_order),
      is_featured: item.is_featured,
      is_public: item.is_public,
    });
    setFormError(null);
    setEditing(item);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.category.trim() || !form.image_url.trim()) {
      setFormError("Title, category, and image URL are required.");
      return;
    }
    const displayOrder =
      form.display_order.trim() === "" ? null : Number(form.display_order);
    if (displayOrder !== null && !Number.isFinite(displayOrder)) {
      setFormError("Display order must be a whole number or left empty.");
      return;
    }

    const payload: PortfolioInput = {
      title: form.title.trim(),
      category: form.category.trim(),
      description: form.description.trim() ? form.description.trim() : null,
      image_url: form.image_url.trim(),
      is_featured: form.is_featured,
      is_public: form.is_public,
      display_order: displayOrder,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updatePortfolio(editing.id, payload);
      } else {
        await createPortfolio(payload);
      }
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save portfolio item.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: PortfolioItem) => {
    if (!window.confirm(`Delete "${item.title}" from the portfolio?`)) return;
    setSaving(true);
    try {
      await removePortfolio(item.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete portfolio item.");
    } finally {
      setSaving(false);
    }
  };

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category))),
    [items]
  );

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query);
      const matchesCategory = filters.category === "all" || item.category === filters.category;
      const matchesFeatured =
        filters.featured === "all" ||
        (filters.featured === "featured" ? item.is_featured : !item.is_featured);
      const matchesVisibility =
        filters.visibility === "all" ||
        (filters.visibility === "public" ? item.is_public : !item.is_public);
      return matchesSearch && matchesCategory && matchesFeatured && matchesVisibility;
    });

    if (filters.sort === "title-asc") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (filters.sort === "title-desc") {
      return [...list].sort((a, b) => b.title.localeCompare(a.title));
    }
    return [...list].sort(
      (a, b) => (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER)
    );
  }, [items, debouncedSearch, filters.category, filters.featured, filters.visibility, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "all" ||
    filters.featured !== "all" ||
    filters.visibility !== "all" ||
    filters.sort !== "order";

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
            <FolderKanban className="w-8 h-8 text-brandGold" />
            Portfolio
          </h1>
          <p className="font-sans text-brandMuted text-sm">
            Curate the featured works shown in the public portfolio and gallery.
          </p>
        </div>
        <button
          onClick={showForm ? resetForm : openAdd}
          className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover rounded-lg px-4 py-2.5 font-sans text-sm font-semibold transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Item"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load portfolio.</p>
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
              {editing ? `Edit "${editing.title}"` : "New Portfolio Item"}
            </h2>
            <span className="text-xs font-sans font-bold uppercase tracking-wider text-brandMuted">
              {editing ? "Editing" : "Creating"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <FieldLabel>Title *</FieldLabel>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Riya & Arjun Wedding"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Category *</FieldLabel>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Wedding"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Image URL *</FieldLabel>
              <input
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="https://…/cover.jpg"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Display Order</FieldLabel>
              <input
                type="number"
                step="1"
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: e.target.value })}
                placeholder="e.g. 1"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Description</FieldLabel>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="A short editorial description of the work."
                rows={3}
                className={`${inputClass} resize-y`}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-6">
            <label className="flex items-center gap-2.5 cursor-pointer font-sans text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="w-4 h-4 accent-[#C9A86A]"
              />
              Featured on home page
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer font-sans text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={form.is_public}
                onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                className="w-4 h-4 accent-[#C9A86A]"
              />
              Visible to the public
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
              {editing ? "Save Changes" : "Add Item"}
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
              aria-label="Search admin portfolio"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search title, category, description..."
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
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Category: All</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              aria-label="Filter by featured highlight"
              value={filters.featured}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  featured: e.target.value as AdminPortfolioFilters["featured"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Featured: All</option>
              <option value="featured">Featured Only</option>
              <option value="standard">Standard Only</option>
            </select>

            <select
              aria-label="Filter by visibility"
              value={filters.visibility}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  visibility: e.target.value as AdminPortfolioFilters["visibility"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Visibility: All</option>
              <option value="public">Public Only</option>
              <option value="private">Private Only</option>
            </select>

            <select
              aria-label="Sort portfolio items"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as AdminPortfolioFilters["sort"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="order">Display Order</option>
              <option value="title-asc">Title: A → Z</option>
              <option value="title-desc">Title: Z → A</option>
            </select>
          </div>
        </div>

        <FilterPresetsBar
          presets={presets}
          onSavePreset={(name) => savePreset(name, filters)}
          onApplyPreset={(saved) => setFilters(saved)}
          onDeletePreset={deletePreset}
          onClearAll={() => setFilters(DEFAULT_ADMIN_PORTFOLIO_FILTERS)}
          hasActiveFilters={hasActiveFilters}
          tone="light"
        />
      </div>

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Image</th>
                <th className="p-4 font-medium">Title</th>
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium">Order</th>
                <th className="p-4 font-medium">Flags</th>
                <th className="p-4 pr-6 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <FolderKanban className="w-8 h-8 text-brandMuted/50 mx-auto mb-3" />
                    <p className="font-serif text-xl text-zinc-900 mb-1">
                      {items.length === 0 ? "No portfolio items yet" : "No matching portfolio items"}
                    </p>
                    <p className="font-sans text-sm text-zinc-500">
                      {items.length === 0
                        ? "Add your first project to start building the gallery."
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
                      <Thumb src={item.image_url} alt={item.title} />
                    </td>
                    <td className="p-4">
                      <p className="font-sans text-sm text-zinc-900 font-semibold">{item.title}</p>
                      {item.description && (
                        <p className="font-sans text-xs text-zinc-500 mt-0.5 max-w-xs truncate">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="p-4 font-sans text-sm text-zinc-700">{item.category}</td>
                    <td className="p-4 font-sans text-sm text-zinc-700">
                      {item.display_order ?? "—"}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {item.is_featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-brandGold/15 text-[#8a6a2f]">
                            <Star className="w-3 h-3" /> Featured
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            item.is_public ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {item.is_public ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {item.is_public ? "Public" : "Private"}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 pr-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          title="Edit item"
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={saving}
                          title="Delete item"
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

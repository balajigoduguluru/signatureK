"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Plus,
  Loader2,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  FileText,
  Eye,
  EyeOff,
  Calendar,
  Search,
} from "lucide-react";
import { FilterPresetsBar } from "@/components/FilterPresetsBar";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useFilterPresets } from "@/lib/hooks/useFilterPresets";
import {
  listBlogPosts,
  createBlogPost,
  updateBlogPost,
  removeBlogPost,
  type BlogPost,
  type BlogPostInput,
} from "@/lib/api/admin";

interface BlogFormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  is_published: boolean;
  published_at: string;
}

const EMPTY_FORM: BlogFormState = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image: "",
  is_published: false,
  published_at: "",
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

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

interface BlogFilters {
  search: string;
  status: "all" | "published" | "draft";
  cover: "all" | "with_cover" | "without_cover";
  sort: "newest" | "oldest" | "title";
}

const DEFAULT_BLOG_FILTERS: BlogFilters = {
  search: "",
  status: "all",
  cover: "all",
  sort: "newest",
};

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<BlogFilters>(DEFAULT_BLOG_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const { presets, savePreset, deletePreset } = useFilterPresets<BlogFilters>(
    "sk-cms-blog-presets"
  );

  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<BlogFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await listBlogPosts();
        if (!cancelled) {
          setPosts(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load blog posts.");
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

  const openEdit = (post: BlogPost) => {
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? "",
      content: post.content,
      cover_image: post.cover_image ?? "",
      is_published: post.is_published,
      published_at: post.published_at ? post.published_at.slice(0, 10) : "",
    });
    setFormError(null);
    setEditing(post);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim() || !form.content.trim()) {
      setFormError("Title, slug, and content are required.");
      return;
    }
    const payload: BlogPostInput = {
      title: form.title.trim(),
      slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
      excerpt: form.excerpt.trim() ? form.excerpt.trim() : null,
      content: form.content.trim(),
      cover_image: form.cover_image.trim() ? form.cover_image.trim() : null,
      is_published: form.is_published,
      published_at: form.published_at ? new Date(form.published_at).toISOString() : null,
    };
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updateBlogPost(editing.id, payload);
      } else {
        await createBlogPost(payload);
      }
      resetForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save blog post.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (post: BlogPost) => {
    setSaving(true);
    try {
      const nextPublished = !post.is_published;
      await updateBlogPost(post.id, {
        is_published: nextPublished,
        published_at: nextPublished
          ? post.published_at ?? new Date().toISOString()
          : post.published_at,
      });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update publication status.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Delete the blog post "${post.title}"?`)) return;
    setSaving(true);
    try {
      await removeBlogPost(post.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete blog post.");
    } finally {
      setSaving(false);
    }
  };

  const filteredPosts = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = posts.filter((post) => {
      const matchesSearch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.slug.toLowerCase().includes(query) ||
        (post.excerpt ?? "").toLowerCase().includes(query);
      const matchesStatus =
        filters.status === "all" ||
        (filters.status === "published" ? post.is_published : !post.is_published);
      const matchesCover =
        filters.cover === "all" ||
        (filters.cover === "with_cover" ? Boolean(post.cover_image) : !post.cover_image);
      return matchesSearch && matchesStatus && matchesCover;
    });

    if (filters.sort === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (filters.sort === "oldest") {
      return [...list].sort((a, b) => {
        const da = a.published_at ? new Date(a.published_at).getTime() : 0;
        const db = b.published_at ? new Date(b.published_at).getTime() : 0;
        return da - db;
      });
    }
    return [...list].sort((a, b) => {
      const da = a.published_at ? new Date(a.published_at).getTime() : 0;
      const db = b.published_at ? new Date(b.published_at).getTime() : 0;
      return db - da;
    });
  }, [posts, debouncedSearch, filters.status, filters.cover, filters.sort]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "all" ||
    filters.cover !== "all" ||
    filters.sort !== "newest";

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
            <FileText className="w-8 h-8 text-brandGold" />
            Blog Posts
          </h1>
          <p className="font-sans text-brandMuted text-sm">
            Write and manage the journal articles published to the site.
          </p>
        </div>
        <button
          onClick={showForm ? resetForm : openAdd}
          className="inline-flex items-center gap-2 bg-brandGold text-zinc-900 hover:bg-brandGoldHover rounded-lg px-4 py-2.5 font-sans text-sm font-semibold transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Post"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load blog posts.</p>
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
              {editing ? `Edit "${editing.title}"` : "New Blog Post"}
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
                placeholder="e.g. Choosing the Perfect Album Finish"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Slug *</FieldLabel>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="e.g. perfect-album-finish"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Cover Image URL</FieldLabel>
              <input
                value={form.cover_image}
                onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
                placeholder="https://…/cover.jpg"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Excerpt</FieldLabel>
              <textarea
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                placeholder="A short summary shown in previews."
                rows={2}
                className={`${inputClass} resize-y`}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Content *</FieldLabel>
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write the full article body here."
                rows={8}
                className={`${inputClass} resize-y`}
              />
            </div>
            <div>
              <FieldLabel>Publish Date</FieldLabel>
              <div className="relative">
                <input
                  type="date"
                  value={form.published_at}
                  onChange={(e) => setForm({ ...form, published_at: e.target.value })}
                  className={`${inputClass} pr-9`}
                />
                <Calendar className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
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
              Publish immediately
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
              {editing ? "Save Changes" : "Create Post"}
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
              aria-label="Search blog posts"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search title, slug, or excerpt..."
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
              aria-label="Filter posts by status"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as BlogFilters["status"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Status: All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>

            <select
              aria-label="Filter posts by cover image"
              value={filters.cover}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  cover: e.target.value as BlogFilters["cover"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="all">Cover: All</option>
              <option value="with_cover">With Cover Image</option>
              <option value="without_cover">No Cover Image</option>
            </select>

            <select
              aria-label="Sort blog posts"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as BlogFilters["sort"],
                }))
              }
              className="bg-zinc-50 border border-brandBorder rounded-lg px-3 py-2 font-sans text-sm text-zinc-800 outline-none focus:border-brandGold cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Title A → Z</option>
            </select>
          </div>
        </div>

        <FilterPresetsBar
          presets={presets}
          onSavePreset={(name) => savePreset(name, filters)}
          onApplyPreset={(saved) => setFilters(saved)}
          onDeletePreset={deletePreset}
          onClearAll={() => setFilters(DEFAULT_BLOG_FILTERS)}
          hasActiveFilters={hasActiveFilters}
          tone="light"
        />
      </div>

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brandBg/50 text-brandMuted font-sans text-xs uppercase tracking-wider border-b border-brandBorder">
                <th className="p-4 pl-6 font-medium">Title</th>
                <th className="p-4 font-medium">Slug</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Published</th>
                <th className="p-4 pr-6 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <FileText className="w-8 h-8 text-brandMuted/50 mx-auto mb-3" />
                    <p className="font-serif text-xl text-zinc-900 mb-1">
                      {posts.length === 0 ? "No blog posts yet" : "No matching blog posts"}
                    </p>
                    <p className="font-sans text-sm text-zinc-500">
                      {posts.length === 0
                        ? "Write your first article to get started."
                        : "Try clearing or adjusting your active filters."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr
                    key={post.id}
                    className="border-b border-brandBorder last:border-0 hover:bg-brandBg/30 transition-colors"
                  >
                    <td className="p-4 pl-6">
                      <p className="font-sans text-sm text-zinc-900 font-semibold">{post.title}</p>
                      {post.excerpt && (
                        <p className="font-sans text-xs text-zinc-500 mt-0.5 max-w-md truncate">
                          {post.excerpt}
                        </p>
                      )}
                    </td>
                    <td className="p-4">
                      <code className="font-sans text-xs text-zinc-500">/{post.slug}</code>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          post.is_published ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {post.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {post.is_published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="p-4 font-sans text-sm text-zinc-700">
                      {formatDate(post.published_at)}
                    </td>
                    <td className="p-4 pr-6">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => togglePublish(post)}
                          disabled={saving}
                          title={post.is_published ? "Unpublish" : "Publish"}
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors disabled:opacity-50"
                        >
                          {post.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => openEdit(post)}
                          title="Edit post"
                          className="p-2 text-zinc-500 hover:text-brandGold transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(post)}
                          disabled={saving}
                          title="Delete post"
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

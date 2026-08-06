# Tier 1 — Conversion Pages & Quote Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the missing Blog, Gallery, and Testimonials/FAQ public pages, wire the pricing calculator's quote CTA into the upload flow, and split the upload page into explicit guest/authenticated flows.

**Architecture:** All new data reads go through real Supabase-backed API routes (same pattern as existing `/api/portfolio`). The FAQ feature adds a `faqs` table (migration + RLS), admin CRUD routes, public read route, and admin CMS page. Public pages are client components using the existing `apiFetch`/`apiGet` helpers and the brand's black/gold design language.

**Tech Stack:** Next.js 16.2.10 (App Router, `src/app`), React 19, TypeScript strict, Tailwind v4, Supabase (RLS on every table), lucide-react icons, framer-motion.

**Spec:** `docs/superpowers/specs/2026-08-07-tier1-conversion-pages-design.md`

## Global Constraints

- All code lives under `signature-k/`. Working directory for every command is `signature-k/`.
- TypeScript strict. Functional components only.
- **No hardcoded pricing or copy** — testimonials/blog/FAQ content comes from the DB via API routes; only section headings/copy may be inline.
- Supabase RLS on every table. Every admin route guards with `AuthenticationError` + role check; public read routes rely on RLS `is_published` policies.
- Use the existing shared fetch helpers: `apiFetch`/`apiGet`/`apiSend` from `src/lib/api/http.ts`, `handleApiError` from `src/lib/utils/errors`.
- Follow the existing admin CRUD route pattern exactly (see `src/app/api/admin/testimonials/route.ts`).
- Follow the existing `admin.ts` helper pattern (import `apiFetch` from `./http`, use `jsonInit`).
- Brand: bg `#0B0B0B` (`brandBg`), surface `brandSurface`, gold `brandGold`, text `brandDark`/`brandMuted`. Headings `font-serif` (Playfair), body `font-sans` (Inter).
- **DB caveat:** the configured Supabase project URL in `.env.local` does not currently resolve (DNS failure), so DB-backed API routes return 500 at runtime. That is pre-existing and out of scope. Verification for code tasks is therefore `npx tsc --noEmit` + `npm run lint` + `npm run build`; runtime curl checks will 500 on DB routes. Do not "fix" this as part of this plan.
- Commit after every task. Use Conventional Commits (`feat:`, `chore:`).

---

### Task 1: FAQ migration (`faqs` table + RLS)

**Files:**
- Create: `signature-k/supabase/migrations/003_faqs.sql`

**Interfaces:**
- Produces: SQL that creates table `public.faqs` with columns `id UUID PK`, `question TEXT NOT NULL`, `answer TEXT NOT NULL`, `display_order INT`, `is_published BOOL DEFAULT false`, `created_at TIMESTAMPTZ DEFAULT now()`. RLS policies: public SELECT on `is_published = true`; admin INSERT/UPDATE/DELETE via `public.get_user_role() = 'admin'`.

- [ ] **Step 1: Create the migration file**

Create `signature-k/supabase/migrations/003_faqs.sql`:

```sql
-- ---------------------------------------------------------------------------
-- 3.x  faqs
-- ---------------------------------------------------------------------------
CREATE TABLE public.faqs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  question      TEXT        NOT NULL,
  answer        TEXT        NOT NULL,
  display_order INTEGER,
  is_published  BOOLEAN     NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.faqs IS 'Frequently asked questions curated by admin and shown on the public Testimonials/FAQ page.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY faqs_select ON public.faqs
  FOR SELECT USING (
    is_published = true
    OR public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_insert ON public.faqs
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_update ON public.faqs
  FOR UPDATE USING (
    public.get_user_role() = 'admin'
  );

CREATE POLICY faqs_delete ON public.faqs
  FOR DELETE USING (
    public.get_user_role() = 'admin'
  );
```

- [ ] **Step 2: Sanity-check the migration file**

Run: `grep -c "CREATE POLICY" supabase/migrations/003_faqs.sql`
Expected: `4` (one per CRUD operation).

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/003_faqs.sql
git commit -m "feat: add faqs table with RLS (migration 003)"
```

---

### Task 2: Admin FAQ CRUD API routes

**Files:**
- Create: `signature-k/src/app/api/admin/faqs/route.ts`
- Create: `signature-k/src/app/api/admin/faqs/[id]/route.ts`

**Interfaces:**
- Consumes: `createClient` from `@/lib/supabase/server`, errors from `@/lib/utils/errors`.
- Produces: `GET /api/admin/faqs` → `{ success, data: FaqRow[] }`; `POST /api/admin/faqs` → 201 `{ success, data: FaqRow }`; `PATCH /api/admin/faqs/[id]` → `{ success, data: FaqRow }`; `DELETE /api/admin/faqs/[id]` → `{ success, data: { message } }`.

- [ ] **Step 1: Create the collection route**

Create `signature-k/src/app/api/admin/faqs/route.ts` (mirrors `src/app/api/admin/testimonials/route.ts`):

```ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError } from '@/lib/utils/errors';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const { data, error } = await supabase.from('faqs').select('*').order('display_order', { ascending: true, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const { data, error } = await supabase.from('faqs').insert(body).select().single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 2: Create the [id] route**

Create `signature-k/src/app/api/admin/faqs/[id]/route.ts`:

```ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, AuthenticationError, AuthorizationError, NotFoundError } from '@/lib/utils/errors';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const body = await request.json();
    const { data, error } = await supabase.from('faqs').update(body).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = (await params).id;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new AuthenticationError();
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin') throw new AuthorizationError();

    const { error } = await supabase.from('faqs').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data: { message: 'Deleted successfully' } });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/admin/faqs
git commit -m "feat: add admin FAQ CRUD API routes"
```

---

### Task 3: Public API routes (faqs, testimonials, blog_posts list + slug)

**Files:**
- Create: `signature-k/src/app/api/faqs/route.ts`
- Create: `signature-k/src/app/api/testimonials/route.ts`
- Create: `signature-k/src/app/api/blog_posts/route.ts`
- Create: `signature-k/src/app/api/blog_posts/[slug]/route.ts`

**Interfaces:**
- Consumes: nothing external (uses `createClient` + `handleApiError`). RLS handles the `is_published` filter.
- Produces: `GET /api/faqs` → `{ success, data: FaqRow[] }` (published, ordered by display_order); `GET /api/testimonials` → `{ success, data: TestimonialRow[] }` (published); `GET /api/blog_posts` → `{ success, data: BlogPostRow[] }` (published, `published_at` desc); `GET /api/blog_posts/[slug]` → `{ success, data: BlogPostRow }`.

- [ ] **Step 1: Create the public FAQ route**

Create `signature-k/src/app/api/faqs/route.ts`:

```ts
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError } from '@/lib/utils/errors';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('faqs')
      .select('*')
      .eq('is_published', true)
      .order('display_order', { ascending: true, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 2: Create the public testimonials route**

Create `signature-k/src/app/api/testimonials/route.ts`:

```ts
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError } from '@/lib/utils/errors';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 3: Create the public blog list route**

Create `signature-k/src/app/api/blog_posts/route.ts`:

```ts
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError } from '@/lib/utils/errors';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false, nullsFirst: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 4: Create the public blog single-post route**

Create `signature-k/src/app/api/blog_posts/[slug]/route.ts`:

```ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, NotFoundError } from '@/lib/utils/errors';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const slug = (await params).slug;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .single();
    if (error || !data) throw new NotFoundError('Post not found');
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleApiError(err);
  }
}
```

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/api/faqs src/app/api/testimonials src/app/api/blog_posts
git commit -m "feat: add public faqs, testimonials, and blog_posts API routes"
```

---

### Task 4: FAQ client helpers + types in `src/lib/api/admin.ts`

**Files:**
- Modify: `signature-k/src/lib/api/admin.ts` (append new section at end of file)

**Interfaces:**
- Consumes: `apiFetch` from `./http` (already imported at top of file).
- Produces: `interface FaqItem { id: string; question: string; answer: string; display_order: number | null; is_published: boolean; }`, `interface FaqInput { question: string; answer: string; display_order?: number | null; is_published?: boolean; }`, and functions `listFaqs(): Promise<FaqItem[]>`, `createFaq(input: FaqInput): Promise<FaqItem>`, `updateFaq(id: string, input: Partial<FaqInput>): Promise<FaqItem>`, `removeFaq(id: string): Promise<void>`.

- [ ] **Step 1: Append the FAQ helpers**

Append to `signature-k/src/lib/api/admin.ts` (note: there is currently an empty `/* FAQ */` section header at the bottom of the file from the earlier cleanup — replace that leftover header block with this):

```ts
/* -------------------------------------------------------------------------- */
/* FAQ                                                                         */
/* -------------------------------------------------------------------------- */

/** A row from the faqs table. */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  display_order: number | null;
  is_published: boolean;
}

/** Shape accepted by POST /api/admin/faqs. */
export interface FaqInput {
  question: string;
  answer: string;
  display_order?: number | null;
  is_published?: boolean;
}

export async function listFaqs(): Promise<FaqItem[]> {
  const data = await apiFetch<FaqItem[]>("/api/admin/faqs");
  return data ?? [];
}

export async function createFaq(input: FaqInput): Promise<FaqItem> {
  return apiFetch<FaqItem>("/api/admin/faqs", jsonInit("POST", input));
}

export async function updateFaq(id: string, input: Partial<FaqInput>): Promise<FaqItem> {
  return apiFetch<FaqItem>(`/api/admin/faqs/${id}`, jsonInit("PATCH", input));
}

export async function removeFaq(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/admin/faqs/${id}`, { method: "DELETE" });
}
```

Note: if the file still contains the old `/* FAQ */` comment header with nothing after it, replace that whole block. Verify there is exactly one `FaqItem`/`listFaqs` definition after editing (the no-op stub from cleanup was already removed).

- [ ] **Step 2: Verify no duplicate definitions**

Run: `grep -c "export async function listFaqs" src/lib/api/admin.ts`
Expected: `1`

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/api/admin.ts
git commit -m "feat: add FAQ admin client helpers"
```

---

### Task 5: Admin CMS FAQ page

**Files:**
- Create: `signature-k/src/app/admin/cms/faq/page.tsx`

**Interfaces:**
- Consumes: `listFaqs`, `createFaq`, `updateFaq`, `removeFaq`, `type FaqItem`, `type FaqInput` from `@/lib/api/admin` (Task 4).
- Produces: a client page at `/admin/cms/faq` that lists FAQs, adds/edits via an inline form, toggles `is_published`, and deletes — following the exact CRUD pattern of `src/app/admin/cms/blog/page.tsx`.

- [ ] **Step 1: Create the FAQ admin page**

Create `signature-k/src/app/admin/cms/faq/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Loader2,
  Pencil,
  Trash2,
  X,
  HelpCircle,
  Eye,
  EyeOff,
} from "lucide-react";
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

export default function AdminFaqPage() {
  const [items, setItems] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FaqFormState>(EMPTY_FORM);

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

      {items.length === 0 ? (
        <div className="text-center py-16 bg-white border border-brandBorder rounded-2xl">
          <HelpCircle className="w-10 h-10 text-zinc-300 mx-auto mb-4" />
          <p className="font-sans text-zinc-500">No FAQs yet. Add your first question above.</p>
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
              {items.map((item) => (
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
```

- [ ] **Step 2: Re-add the FAQ card to the CMS index**

Modify `signature-k/src/app/admin/cms/page.tsx` — re-add the FAQ section link to the `SECTIONS` array (it was removed during cleanup). The new section entry:

```tsx
  {
    href: "/admin/cms/faq",
    icon: HelpCircle,
    title: "FAQ",
    description: "Answer the common questions from photographers and families.",
    meta: "faqs table",
  },
```

Also restore the `HelpCircle` import in that file's `lucide-react` import line.

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Lint**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/cms/faq src/app/admin/cms/page.tsx
git commit -m "feat: add admin FAQ CMS page"
```

---

### Task 6: Public Blog listing page

**Files:**
- Create: `signature-k/src/app/(main)/blog/page.tsx`

**Interfaces:**
- Consumes: `apiGet` from `@/lib/api/http`, and a `BlogPostRow` type defined inline (id, title, slug, excerpt, content, cover_image, is_published, published_at, created_at). `formatDate`-style formatting is defined inline in the page.
- Produces: a client page at `/blog` listing published posts as cards linking to `/blog/[slug]`.

- [ ] **Step 1: Create the blog listing page**

Create `signature-k/src/app/(main)/blog/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Loader2, ArrowRight, CalendarDays } from "lucide-react";
import { apiGet } from "@/lib/api/http";

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<BlogPostRow[]>("/api/blog_posts")
      .then((data) => {
        if (active) setPosts(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load posts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">The Journal</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">Stories &amp; Craft</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Musings on album design, printing, and the art of preserving memory.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
          </div>
        ) : error ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
            <p className="font-sans text-brandMuted mb-4">{error}</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-sans text-brandMuted">New stories are on the way. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
              >
                <Link href={`/blog/${post.slug}`} className="group block bg-brandSurface border border-brandBorder rounded-3xl overflow-hidden hover:border-brandGold/40 transition-colors">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    {post.cover_image ? (
                      <Image
                        src={post.cover_image}
                        alt={post.title}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-brandDark/40" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-brandDark/70 to-transparent opacity-60" />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-brandMuted font-sans text-xs mb-3">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {formatDate(post.published_at ?? post.created_at)}
                    </div>
                    <h2 className="font-serif text-xl text-brandDark leading-snug mb-3 group-hover:text-brandGold transition-colors">
                      {post.title}
                    </h2>
                    {post.excerpt && (
                      <p className="font-sans text-sm text-brandMuted leading-relaxed mb-4 line-clamp-3">{post.excerpt}</p>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-brandGold font-sans text-xs uppercase tracking-widest font-semibold">
                      Read Story <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(main)/blog"
git commit -m "feat: add public blog listing page"
```

---

### Task 7: Public Blog detail page

**Files:**
- Create: `signature-k/src/app/(main)/blog/[slug]/page.tsx`

**Interfaces:**
- Consumes: `apiGet` from `@/lib/api/http`, `useParams` from `next/navigation` for the slug, and the same `BlogPostRow` shape (re-declared inline).
- Produces: a client page at `/blog/[slug]` rendering the full post.

- [ ] **Step 1: Create the blog detail page**

Create `signature-k/src/app/(main)/blog/[slug]/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Loader2, ArrowLeft, CalendarDays } from "lucide-react";
import { apiGet } from "@/lib/api/http";

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<BlogPostRow>(`/api/blog_posts/${encodeURIComponent(params.slug)}`)
      .then((data) => {
        if (active) setPost(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load post.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brandBg flex items-center justify-center pt-28">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-brandBg pt-28 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-sans text-brandMuted mb-6">{error ?? "Post not found."}</p>
          <Link href="/blog" className="inline-flex items-center gap-2 text-brandGold font-sans text-sm uppercase tracking-widest font-semibold">
            <ArrowLeft className="w-4 h-4" /> Back to Journal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <article className="max-w-3xl mx-auto">
        <Link href="/blog" className="inline-flex items-center gap-2 text-brandMuted hover:text-brandGold font-sans text-sm uppercase tracking-widest font-semibold mb-10 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Journal
        </Link>

        <header className="mb-12">
          <div className="flex items-center gap-2 text-brandMuted font-sans text-sm mb-4">
            <CalendarDays className="w-4 h-4" />
            {formatDate(post.published_at ?? post.created_at)}
          </div>
          <h1 className="font-serif text-4xl md:text-5xl text-brandDark leading-tight mb-6">{post.title}</h1>
          {post.excerpt && (
            <p className="font-sans text-brandMuted text-lg leading-relaxed font-light">{post.excerpt}</p>
          )}
        </header>

        {post.cover_image && (
          <div className="relative aspect-[16/9] rounded-3xl overflow-hidden mb-12">
            <Image src={post.cover_image} alt={post.title} fill className="object-cover" />
          </div>
        )}

        <div className="prose prose-invert prose-gold font-sans text-brandDark leading-loose">
          {post.content.split("\n\n").map((paragraph, i) => (
            <p key={i} className="mb-6">{paragraph}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(main)/blog/[slug]"
git commit -m "feat: add public blog detail page"
```

---

### Task 8: Public Gallery page

**Files:**
- Create: `signature-k/src/app/(main)/gallery/page.tsx`

**Interfaces:**
- Consumes: `apiGet` from `@/lib/api/http`; `PortfolioItem` shape from `@/lib/api/portfolio` (id, title, category, description, image_url, is_public, is_featured, display_order).
- Produces: a client page at `/gallery` showing a fullscreen lightbox/slideshow over featured portfolio items.

- [ ] **Step 1: Create the gallery page**

Create `signature-k/src/app/(main)/gallery/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { getPortfolioItems, type PortfolioItem } from "@/lib/api/portfolio";

export default function GalleryPage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getPortfolioItems()
      .then((data) => {
        if (active) setItems(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load gallery.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const move = useCallback((dir: 1 | -1) => {
    setActiveIndex((current) => {
      if (current === null || items.length === 0) return current;
      return (current + dir + items.length) % items.length;
    });
  }, [items.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, move]);

  const featured = items.filter((item) => item.is_featured);
  const gallery = featured.length > 0 ? featured : items;

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">The Gallery</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">A Curated Collection</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Click any piece to view it fullscreen.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
          </div>
        ) : error ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
            <p className="font-sans text-brandMuted mb-4">{error}</p>
          </div>
        ) : gallery.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-sans text-brandMuted">The gallery is being curated. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {gallery.map((item, i) => (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(i)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
                className="relative aspect-square rounded-2xl overflow-hidden bg-brandSurface border border-brandBorder group cursor-pointer"
                aria-label={`View ${item.title}`}
              >
                <Image
                  src={item.image_url}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brandDark/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-5">
                  <div className="text-left">
                    <span className="text-brandGold font-sans text-[0.6rem] tracking-widest uppercase mb-1 block">{item.category}</span>
                    <h3 className="text-brandSurface font-serif text-lg">{item.title}</h3>
                  </div>
                </div>
                <div className="absolute top-3 right-3 bg-black/30 backdrop-blur-md p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ZoomIn className="w-4 h-4 text-white" />
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {activeIndex !== null && gallery[activeIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center"
            onClick={() => setActiveIndex(null)}
          >
            <button
              className="absolute top-6 right-6 text-white/70 hover:text-white p-2 cursor-pointer"
              onClick={() => setActiveIndex(null)}
              aria-label="Close"
            >
              <X className="w-7 h-7" />
            </button>

            <button
              className="absolute left-4 md:left-8 text-white/70 hover:text-brandGold p-2 cursor-pointer"
              onClick={(e) => { e.stopPropagation(); move(-1); }}
              aria-label="Previous"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>

            <div className="relative w-full max-w-5xl aspect-[4/3] mx-4" onClick={(e) => e.stopPropagation()}>
              <Image
                src={gallery[activeIndex].image_url}
                alt={gallery[activeIndex].title}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <button
              className="absolute right-4 md:right-8 text-white/70 hover:text-brandGold p-2 cursor-pointer"
              onClick={(e) => { e.stopPropagation(); move(1); }}
              aria-label="Next"
            >
              <ChevronRight className="w-8 h-8" />
            </button>

            <div className="absolute bottom-8 inset-x-0 text-center px-6">
              <span className="text-brandGold font-sans text-[0.65rem] tracking-widest uppercase block mb-1">{gallery[activeIndex].category}</span>
              <h3 className="text-white font-serif text-2xl">{gallery[activeIndex].title}</h3>
              <p className="text-white/60 font-sans text-sm mt-2">{activeIndex + 1} / {gallery.length}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

(The imports above only pull `getPortfolioItems` + `PortfolioItem` from `@/lib/api/portfolio` — no `apiGet` import. Use `getPortfolioItems()` as shown.)

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: no unused-import errors.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(main)/gallery"
git commit -m "feat: add public gallery page with fullscreen lightbox"
```

---

### Task 9: Public Testimonials/FAQ page

**Files:**
- Create: `signature-k/src/app/(main)/testimonials/page.tsx`

**Interfaces:**
- Consumes: `apiGet` from `@/lib/api/http`; inline `TestimonialRow` and `FaqRow` types; `formatDate`-style inline formatting.
- Produces: a client page at `/testimonials` with testimonial cards + an FAQ accordion.

- [ ] **Step 1: Create the testimonials/FAQ page**

Create `signature-k/src/app/(main)/testimonials/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, ChevronDown, Quote, Star } from "lucide-react";
import { apiGet } from "@/lib/api/http";

interface TestimonialRow {
  id: string;
  name: string;
  role: string | null;
  content: string;
  rating: number;
  avatar_url: string | null;
  is_published: boolean;
  created_at: string;
}

interface FaqRow {
  id: string;
  question: string;
  answer: string;
  display_order: number | null;
  is_published: boolean;
}

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<TestimonialRow[]>("/api/testimonials"),
      apiGet<FaqRow[]>("/api/faqs"),
    ])
      .then(([t, f]) => {
        if (active) {
          setTestimonials(t ?? []);
          setFaqs(f ?? []);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">Client Love</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">Testimonials &amp; FAQ</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            What photographers and families say about working with Signature K.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
          </div>
        ) : error ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
            <p className="font-sans text-brandMuted mb-4">{error}</p>
          </div>
        ) : (
          <>
            {/* Testimonials */}
            <section className="mb-24">
              {testimonials.length === 0 ? (
                <p className="text-center font-sans text-brandMuted py-12">Client stories are being collected.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {testimonials.map((t, i) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: i * 0.05 }}
                      className="bg-brandSurface border border-brandBorder rounded-3xl p-8 flex flex-col"
                    >
                      <Quote className="w-8 h-8 text-brandGold/60 mb-6" />
                      <p className="font-serif text-lg text-brandDark leading-relaxed mb-8 flex-1">{t.content}</p>
                      <div className="flex items-center gap-4 pt-6 border-t border-brandBorder/60">
                        {t.avatar_url ? (
                          <div className="w-12 h-12 rounded-full overflow-hidden relative">
                            <Image src={t.avatar_url} alt={t.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-brandDark/60 flex items-center justify-center font-serif text-brandGold">
                            {t.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-sans text-sm font-semibold text-brandDark">{t.name}</p>
                          {t.role && <p className="font-sans text-xs text-brandMuted">{t.role}</p>}
                          <div className="flex gap-0.5 mt-1">
                            {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map((_, s) => (
                              <Star key={s} className="w-3 h-3 fill-brandGold text-brandGold" />
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {/* FAQ */}
            <section className="max-w-3xl mx-auto">
              <h2 className="font-serif text-4xl text-brandDark mb-10 text-center">Frequently Asked Questions</h2>
              {faqs.length === 0 ? (
                <p className="text-center font-sans text-brandMuted py-12">FAQ is being prepared.</p>
              ) : (
                <div className="space-y-4">
                  {faqs.map((faq) => {
                    const open = openFaq === faq.id;
                    return (
                      <div key={faq.id} className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(open ? null : faq.id)}
                          className="w-full flex items-center justify-between gap-4 p-6 text-left cursor-pointer"
                        >
                          <span className="font-serif text-lg text-brandDark">{faq.question}</span>
                          <ChevronDown className={`w-5 h-5 text-brandGold transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                        </button>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.3 }}
                              className="overflow-hidden"
                            >
                              <p className="px-6 pb-6 font-sans text-brandMuted leading-relaxed">{faq.answer}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(main)/testimonials"
git commit -m "feat: add public testimonials/FAQ page"
```

---

### Task 10: Header nav links

**Files:**
- Modify: `signature-k/src/components/Header.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: nav links for `/blog`, `/gallery`, `/testimonials` added to the desktop nav, matching the existing style.

- [ ] **Step 1: Add the three nav links**

In `signature-k/src/components/Header.tsx`, inside the desktop `<nav>` (the `<Link>` list from "home" to "contact"), insert three links after "contact" (keeping the same className pattern):

```tsx
          <Link href="/blog" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">blog</Link>
          <Link href="/gallery" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">gallery</Link>
          <Link href="/testimonials" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">testimonials</Link>
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Header.tsx
git commit -m "feat: add blog, gallery, and testimonials links to header nav"
```

---

### Task 11: Pricing CTA → upload pre-fill

**Files:**
- Modify: `signature-k/src/app/(main)/pricing/page.tsx`
- Modify: `signature-k/src/app/(main)/upload/page.tsx`

**Interfaces:**
- Consumes: pricing page's existing `tier`, `collection`, `finish`, `size`, `sheetCount`, `estimatedTotal` state.
- Produces: the CTA becomes `/upload?tier=...&collection=...&finish=...&size=...&sheets=...`; upload page reads these via `useSearchParams` and pre-fills `designTier`, `printCollection`, `finish`, `sizeTier`, `sheetCount` (authenticated) or folds them into the guest enquiry message.

- [ ] **Step 1: Update the pricing CTA**

In `signature-k/src/app/(main)/pricing/page.tsx`, the CTA at the bottom is:

```tsx
            <Link href="/contact" className="mt-8 bg-brandDark text-brandSurface px-8 py-3 rounded-full font-sans text-sm font-medium hover:bg-brandGold transition-colors">
              Request Official Quote
            </Link>
```

Replace it so the link only shows when `estimatedTotal !== null` and carries the config:

```tsx
            {estimatedTotal !== null && (
              <Link
                href={`/upload?tier=${encodeURIComponent(tier)}&collection=${encodeURIComponent(collection)}&finish=${encodeURIComponent(finish)}&size=${encodeURIComponent(size)}&sheets=${sheetCount}`}
                className="mt-8 inline-block bg-brandDark text-brandSurface px-8 py-3 rounded-full font-sans text-sm font-medium hover:bg-brandGold transition-colors"
              >
                Request Official Quote
              </Link>
            )}
```

- [ ] **Step 2: Update the upload page to read pre-fill params**

In `signature-k/src/app/(main)/upload/page.tsx`:

1. Add the import for `useSearchParams`:

```tsx
import { useSearchParams } from "next/navigation";
```

2. Inside the component, after the `useState` declarations, read the params on mount and pre-fill (merge into the existing `useEffect` that fetches `/api/auth/me`, or add a second effect):

```tsx
  const searchParams = useSearchParams();

  useEffect(() => {
    const tier = searchParams.get("tier");
    const collection = searchParams.get("collection");
    const finish = searchParams.get("finish");
    const size = searchParams.get("size");
    const sheets = searchParams.get("sheets");

    if (tier && (tier === "basic" || tier === "standard" || tier === "premium")) {
      setDesignTier(tier as DesignTier);
    }
    if (collection) setPrintCollection(collection);
    if (finish) setFinish(finish);
    if (size) setSizeTier(size);
    if (sheets && Number.isInteger(Number(sheets))) setSheetCount(String(sheets));
  }, [searchParams]);
```

3. For guests, the configured fields are not shown, so fold the config into the enquiry message. In `handleSubmit`, inside the `else` (guest) branch, replace the existing `message` array construction:

```tsx
        const message = [
          projectName.trim() ? `Project: ${projectName.trim()}` : null,
          `Drive link: ${driveLink.trim()}`,
          notes.trim() ? `Notes: ${notes.trim()}` : null,
        ]
          .filter(Boolean)
          .join("\n");
```

with a version that appends the pre-filled quote configuration (when present):

```tsx
        const configLine = [designTier, printCollection, finish, sizeTier]
          .map((v) => v.trim())
          .filter(Boolean)
          .join(" / ");
        const message = [
          projectName.trim() ? `Project: ${projectName.trim()}` : null,
          `Drive link: ${driveLink.trim()}`,
          configLine ? `Configuration: ${configLine} (${sheetCount} sheets)` : null,
          notes.trim() ? `Notes: ${notes.trim()}` : null,
        ]
          .filter(Boolean)
          .join("\n");
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (If the page is now used inside a `<Suspense>` boundary requirement triggers, wrap the default export in `<Suspense>` as `next/navigation` requires — follow the pattern in the old `(auth)/login` page. Add `import { Suspense } from "react"` if needed.)

- [ ] **Step 4: Lint**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(main)/pricing/page.tsx" "src/app/(main)/upload/page.tsx"
git commit -m "feat: carry pricing estimate into upload flow as pre-fill"
```

---

### Task 12: Split upload page into guest / authenticated flows

**Files:**
- Modify: `signature-k/src/app/(main)/upload/page.tsx`

**Interfaces:**
- Consumes: the existing `authStatus`, all existing form state, `useSearchParams` pre-fill from Task 11.
- Produces: distinct headings + an auth-aware banner based on `authStatus`, with the guest flow labeled "Request a Quote" and the authenticated flow labeled "Start an Order".

- [ ] **Step 1: Branch the page heading and copy by auth state**

In `signature-k/src/app/(main)/upload/page.tsx`, replace the static header block:

```tsx
        <div className="text-center mb-16">
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">Start a Project</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Submit your curated Google Drive links for album design and editing. Please ensure sharing settings are set to &quot;Anyone with the link&quot;.
          </p>
        </div>
```

with an auth-aware version:

```tsx
        <div className="text-center mb-10">
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">
            {authStatus === "authenticated" ? "Start an Order" : "Request a Quote"}
          </h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            {authStatus === "authenticated"
              ? "Configure your album and submit your images. We'll confirm your order and begin design."
              : "Share your Google Drive link and our studio will prepare a quotation for you."}
          </p>
        </div>

        {authStatus !== "loading" && (
          <div className="max-w-3xl mx-auto mb-10">
            <div className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-4 ${authStatus === "authenticated" ? "border-brandGold/30 bg-brandGold/5" : "border-brandBorder bg-brandSurface"}`}>
              <p className="font-sans text-sm text-brandMuted">
                {authStatus === "authenticated"
                  ? "You're signed in — this will create an order."
                  : "Not signed in — this will be sent as a quote request."}
              </p>
              <Link
                href={authStatus === "authenticated" ? "/pricing" : "/portal/login"}
                className="shrink-0 text-brandGold hover:text-brandGoldHover font-sans text-xs uppercase tracking-widest font-semibold transition-colors"
              >
                {authStatus === "authenticated" ? "Just requesting a quote?" : "Sign in to start an order"}
              </Link>
            </div>
          </div>
        )}
```

Ensure `Link` is imported from `next/link` (it is not currently in the upload page imports — add it).

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 4: Full build**

Run: `npm run build`
Expected: succeeds, all routes compile.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(main)/upload/page.tsx"
git commit -m "feat: split upload page into explicit guest and authenticated flows"
```

---

## Self-Review

**Spec coverage:**
- Item 5 (pricing CTA → upload) → Task 11 ✓
- Item 6 (upload split) → Task 12 ✓
- Item 7 Blog (public API + listing + detail) → Tasks 3, 6, 7 ✓
- Item 7 Gallery (over portfolio, lightbox) → Task 8 ✓
- Item 7 Testimonials/FAQ page → Task 9 ✓
- Item 7 real FAQ feature (migration, admin CRUD, public API, admin page) → Tasks 1, 2, 3, 4, 5 ✓
- Item 7 header nav → Task 10 ✓
- Error/empty handling → included in every page task ✓

**Placeholders:** none — every step has concrete code and commands.

**Type consistency:** `FaqItem`/`FaqInput` defined in Task 4, used in Tasks 2/3 (row shapes) and Task 5. `BlogPostRow` and `TestimonialRow`/`FaqRow` are declared inline where used (client pages), consistent with how the portfolio page declares its row usage via the shared `PortfolioItem` type. The public `apiGet` helper from `http.ts` is used in Tasks 6, 7, 9. `getPortfolioItems`/`PortfolioItem` from `@/lib/api/portfolio` is used in Task 8.

---
*© Signature K — Prepared by balajigoduguluru*

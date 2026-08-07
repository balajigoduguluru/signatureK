// Typed client helpers for the admin content-management API surface.
// Covers the /api/admin/{analytics,pricing,portfolio,testimonials,blog_posts,toggles}
// endpoints (all real, Supabase-backed, RLS-guarded). Every helper is "use client"
// safe — it is a plain `fetch` wrapper with no server-only imports — and throws a
// user-readable Error on failure so callers can render loading/error/empty states.

import type { PricingRow } from "./pricing";
import type { PortfolioItem } from "./portfolio";
import { apiFetch } from "./http";

export type { PricingRow, PortfolioItem };

/** JSON request init for POST/PATCH bodies. */
function jsonInit(method: string, payload: unknown): RequestInit {
  return {
    method,
    body: JSON.stringify(payload),
  };
}

/* -------------------------------------------------------------------------- */
/* Pricing matrix                                                              */
/* -------------------------------------------------------------------------- */

/** Shape accepted by POST /api/admin/pricing (rate is per-sheet INR). */
export interface PricingInput {
  tier: string;
  collection: string;
  finish: string;
  size: string;
  rate: number;
  is_active?: boolean;
}

export async function listPricing(): Promise<PricingRow[]> {
  const data = await apiFetch<PricingRow[]>("/api/admin/pricing");
  return data ?? [];
}

export async function createPricing(input: PricingInput): Promise<PricingRow> {
  return apiFetch<PricingRow>("/api/admin/pricing", jsonInit("POST", input));
}

export async function updatePricing(id: string, input: Partial<PricingInput>): Promise<PricingRow> {
  return apiFetch<PricingRow>(`/api/admin/pricing/${id}`, jsonInit("PATCH", input));
}

export async function removePricing(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/admin/pricing/${id}`, { method: "DELETE" });
}

/* -------------------------------------------------------------------------- */
/* Portfolio                                                                   */
/* -------------------------------------------------------------------------- */

/** Shape accepted by POST /api/admin/portfolio. `image_url` is required. */
export interface PortfolioInput {
  title: string;
  category: string;
  description?: string | null;
  image_url: string;
  is_public?: boolean;
  is_featured?: boolean;
  display_order?: number | null;
}

export async function listPortfolio(): Promise<PortfolioItem[]> {
  const data = await apiFetch<PortfolioItem[]>("/api/admin/portfolio");
  return data ?? [];
}

export async function createPortfolio(input: PortfolioInput): Promise<PortfolioItem> {
  return apiFetch<PortfolioItem>("/api/admin/portfolio", jsonInit("POST", input));
}

export async function updatePortfolio(
  id: string,
  input: Partial<PortfolioInput>
): Promise<PortfolioItem> {
  return apiFetch<PortfolioItem>(`/api/admin/portfolio/${id}`, jsonInit("PATCH", input));
}

export async function removePortfolio(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/admin/portfolio/${id}`, { method: "DELETE" });
}

/* -------------------------------------------------------------------------- */
/* Testimonials                                                                */
/* -------------------------------------------------------------------------- */

/** A row from the testimonials table. */
export interface Testimonial {
  id: string;
  name: string;
  role: string | null;
  content: string;
  rating: number;
  avatar_url: string | null;
  is_published: boolean;
}

/** Shape accepted by POST /api/admin/testimonials (rating is 1-5). */
export interface TestimonialInput {
  name: string;
  role?: string | null;
  content: string;
  rating: number;
  avatar_url?: string | null;
  is_published?: boolean;
}

export async function listTestimonials(): Promise<Testimonial[]> {
  const data = await apiFetch<Testimonial[]>("/api/admin/testimonials");
  return data ?? [];
}

export async function createTestimonial(input: TestimonialInput): Promise<Testimonial> {
  return apiFetch<Testimonial>("/api/admin/testimonials", jsonInit("POST", input));
}

export async function updateTestimonial(
  id: string,
  input: Partial<TestimonialInput>
): Promise<Testimonial> {
  return apiFetch<Testimonial>(`/api/admin/testimonials/${id}`, jsonInit("PATCH", input));
}

export async function removeTestimonial(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/admin/testimonials/${id}`, { method: "DELETE" });
}

/* -------------------------------------------------------------------------- */
/* Blog posts                                                                  */
/* -------------------------------------------------------------------------- */

/** A row from the blog_posts table. */
export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  is_published: boolean;
  published_at: string | null;
}

/** Shape accepted by POST /api/admin/blog_posts. */
export interface BlogPostInput {
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  cover_image?: string | null;
  is_published?: boolean;
  published_at?: string | null;
}

export async function listBlogPosts(): Promise<BlogPost[]> {
  const data = await apiFetch<BlogPost[]>("/api/admin/blog_posts");
  return data ?? [];
}

export async function createBlogPost(input: BlogPostInput): Promise<BlogPost> {
  return apiFetch<BlogPost>("/api/admin/blog_posts", jsonInit("POST", input));
}

export async function updateBlogPost(id: string, input: Partial<BlogPostInput>): Promise<BlogPost> {
  return apiFetch<BlogPost>(`/api/admin/blog_posts/${id}`, jsonInit("PATCH", input));
}

export async function removeBlogPost(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/admin/blog_posts/${id}`, { method: "DELETE" });
}

/* -------------------------------------------------------------------------- */
/* Feature toggles                                                             */
/* -------------------------------------------------------------------------- */

/** A row from the feature_toggles table. */
export interface FeatureToggle {
  id: string;
  key: string;
  label: string;
  is_enabled: boolean;
}

export async function listToggles(): Promise<FeatureToggle[]> {
  const data = await apiFetch<FeatureToggle[]>("/api/admin/toggles");
  return data ?? [];
}

export async function updateToggle(id: string, isEnabled: boolean): Promise<FeatureToggle> {
  return apiFetch<FeatureToggle>(
    "/api/admin/toggles",
    jsonInit("PATCH", { id, is_enabled: isEnabled })
  );
}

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

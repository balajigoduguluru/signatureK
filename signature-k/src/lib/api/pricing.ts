// Pricing data — fetched from the real `GET /api/pricing` endpoint.
// The API returns active rows from the Supabase `pricing` matrix:
// tier × collection × finish × size → rate (per-sheet INR).

export interface PricingRow {
  id: string;
  tier: string; // basic | standard | premium
  collection: string;
  finish: string;
  size: string;
  rate: number;
  is_active: boolean;
}

interface PricingApiResponse {
  success: boolean;
  data?: PricingRow[];
  error?: string | null;
}

export async function getPricing(): Promise<PricingRow[]> {
  const res = await fetch("/api/pricing");
  if (!res.ok) {
    throw new Error(`Failed to load pricing (${res.status})`);
  }
  const json: PricingApiResponse = await res.json();
  if (!json.success || !Array.isArray(json.data)) {
    throw new Error(json.error ?? "Failed to load pricing");
  }
  return json.data;
}

// --- Derived option lists (pure helpers over the real DB rows) ---

export function getTiers(rows: PricingRow[]): string[] {
  return Array.from(new Set(rows.map((r) => r.tier))).sort();
}

export function getCollections(rows: PricingRow[], tier: string): string[] {
  return Array.from(new Set(rows.filter((r) => r.tier === tier).map((r) => r.collection))).sort();
}

export function getFinishes(rows: PricingRow[], tier: string, collection: string): string[] {
  return Array.from(
    new Set(rows.filter((r) => r.tier === tier && r.collection === collection).map((r) => r.finish))
  ).sort();
}

export function getSizes(rows: PricingRow[], tier: string, collection: string, finish: string): string[] {
  return Array.from(
    new Set(
      rows.filter((r) => r.tier === tier && r.collection === collection && r.finish === finish).map((r) => r.size)
    )
  ).sort();
}

export function getRate(
  rows: PricingRow[],
  tier: string,
  collection: string,
  finish: string,
  size: string
): number | null {
  const match = rows.find(
    (r) =>
      r.tier === tier &&
      r.collection === collection &&
      r.finish === finish &&
      r.size === size
  );
  return match ? match.rate : null;
}

export const MIN_SHEET_COUNT = 10;
export const MAX_SHEET_COUNT = 100;
export const DEFAULT_SHEET_COUNT = 30;
export const SHEET_PRESETS = [20, 30, 40, 60, 80] as const;

export function clampSheetCount(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SHEET_COUNT;
  return Math.min(MAX_SHEET_COUNT, Math.max(MIN_SHEET_COUNT, Math.round(value)));
}

export interface QuoteBreakdown {
  ratePerSheet: number | null;
  sheetCount: number;
  pageCount: number;
  estimatedTotal: number | null;
  estimatedPhotosMin: number;
  estimatedPhotosMax: number;
}

export function calculateQuoteBreakdown(
  rows: PricingRow[],
  params: {
    tier: string;
    collection: string;
    finish: string;
    size: string;
    sheetCount: number;
  }
): QuoteBreakdown {
  const safeSheets = clampSheetCount(params.sheetCount);
  const ratePerSheet = getRate(
    rows,
    params.tier,
    params.collection,
    params.finish,
    params.size
  );
  return {
    ratePerSheet,
    sheetCount: safeSheets,
    pageCount: safeSheets * 2,
    estimatedTotal: ratePerSheet !== null ? ratePerSheet * safeSheets : null,
    estimatedPhotosMin: safeSheets * 2,
    estimatedPhotosMax: safeSheets * 3,
  };
}


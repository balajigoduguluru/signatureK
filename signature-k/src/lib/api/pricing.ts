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

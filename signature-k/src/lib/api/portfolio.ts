// Portfolio data — fetched from the real `GET /api/portfolio` endpoint.
// The API returns public portfolio rows from the Supabase `portfolio` table.

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  description: string | null;
  image_url: string;
  is_public: boolean;
  is_featured: boolean;
  display_order: number | null;
}

interface PortfolioApiResponse {
  success: boolean;
  data?: PortfolioItem[];
  error?: string | null;
}

export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  const res = await fetch("/api/portfolio");
  if (!res.ok) {
    throw new Error(`Failed to load portfolio (${res.status})`);
  }
  const json: PortfolioApiResponse = await res.json();
  if (!json.success || !Array.isArray(json.data)) {
    throw new Error(json.error ?? "Failed to load portfolio");
  }
  return json.data;
}

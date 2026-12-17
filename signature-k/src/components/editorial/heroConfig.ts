export interface NavLinkItem {
  label: string;
  href: string;
}

export interface HeroAlbumSizeOption {
  id: string;
  label: string;
  indicativeRateInr: number;
}

export interface HeroTrustMarker {
  title: string;
  detail: string;
}

export const DEFAULT_ANNOUNCEMENT = 'Now booking Q1–Q2 2027 heirloom commissions';
export const DEFAULT_ANNOUNCEMENT_HREF = '/upload';

export const ATELIER_NAV_LEFT: readonly NavLinkItem[] = [
  { label: 'Editions', href: '/#editions' },
  { label: 'Portfolio', href: '/#portfolio' },
  { label: 'Process', href: '/#process' },
];

export const ATELIER_NAV_RIGHT: readonly NavLinkItem[] = [
  { label: 'Packages', href: '/#packages' },
  { label: 'Journal', href: '/blog' },
  { label: 'Client Portal', href: '/portal/orders' },
];

export const HERO_TRUST_MARKERS: readonly HeroTrustMarker[] = [
  { title: 'Archival Linen', detail: '800 gsm Cotton Rag' },
  { title: 'Hand-Bound', detail: 'Flush-Mount Layflat' },
  { title: '100-Yr Pigment', detail: 'Museum Lightfast Inks' },
];

export const HERO_ALBUM_SIZES: readonly HeroAlbumSizeOption[] = [
  { id: '10x10', label: '10 × 10 in Square', indicativeRateInr: 220 },
  { id: '12x18', label: '12 × 18 in Portrait', indicativeRateInr: 280 },
  { id: '12x36', label: '12 × 36 in Panoramic', indicativeRateInr: 450 },
  { id: '14x40', label: '14 × 40 in Exhibition', indicativeRateInr: 560 },
];

export const HERO_SPREAD_OPTIONS: readonly number[] = [20, 30, 40, 60];

export function estimateQuickConfigureTotal(sizeId: string, sheets: number): number {
  const matched =
    HERO_ALBUM_SIZES.find((item) => item.id === sizeId) ?? HERO_ALBUM_SIZES[2];
  const safeSheets = Number.isFinite(sheets) ? Math.max(10, Math.min(100, Math.round(sheets))) : 30;
  return matched.indicativeRateInr * safeSheets;
}

export function buildPricingConfiguratorHref(params: {
  size: string;
  sheets: number;
}): string {
  const search = new URLSearchParams({
    size: params.size,
    sheets: String(Math.max(10, Math.min(100, Math.round(params.sheets)))),
  });
  return `/pricing?${search.toString()}`;
}

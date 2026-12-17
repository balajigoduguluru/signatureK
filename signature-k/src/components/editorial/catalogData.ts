import { DESIGN_TIER_REVISIONS, type DesignTier } from '@/types/enums';
import { calculateQuoteBreakdown, type PricingRow } from '@/lib/api/pricing';
import type { PortfolioItem } from '@/lib/api/portfolio';

export interface SelectedCommissionItem {
  id: string;
  coupleOrProject: string;
  editionType: string;
  year: string;
  coverSrc: string;
  coverAlt: string;
  formatSize: string;
  spreadCount: number;
  isArched?: boolean;
  spreadImages: readonly string[];
}

export interface EditionCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  tier: DesignTier;
  collection: string;
  finish: string;
  size: string;
  sheets: number;
  leadTimeDays: number;
  startingPriceInr: number;
  coverSrc: string;
  coverAlt: string;
  spreadImages: readonly string[];
  materialHighlight: string;
}

export interface CommissionTierPackage {
  id: string;
  name: string;
  subtitle: string;
  tier: DesignTier;
  collection: string;
  finish: string;
  size: string;
  sheets: number;
  basePriceInr: number;
  badgeLabel?: string;
  featured?: boolean;
  spreadSpec: string;
  paperGsmSpec: string;
  clamshellSpec: string;
  revisionRounds: number;
}

const LOCAL_SPREAD_GALLERY: readonly string[] = [
  '/luxury_album_dark.png',
  '/hero_bg_1.jpg',
  '/hero_bg_2.jpg',
  '/hero_album.png',
  '/cinematic_bg.png',
  '/hero-album.png',
];

export const DEFAULT_SELECTED_COMMISSIONS: readonly SelectedCommissionItem[] = [
  {
    id: 'comm-udaipur-2026',
    coupleOrProject: 'Ananya & Vikram',
    editionType: 'Collector Clamshell Edition',
    year: '2026',
    coverSrc: '/hero_bg_1.jpg',
    coverAlt: 'Ananya and Vikram hand-bound Udaipur editorial wedding album cover portrait',
    formatSize: '12x36',
    spreadCount: 40,
    isArched: true,
    spreadImages: LOCAL_SPREAD_GALLERY,
  },
  {
    id: 'comm-jaipur-2026',
    coupleOrProject: 'Meera & Kabir',
    editionType: 'Silk Velvet Monograph',
    year: '2026',
    coverSrc: '/hero_bg_2.jpg',
    coverAlt: 'Meera and Kabir silk velvet fine art wedding book in warm limestone tones',
    formatSize: '12x18',
    spreadCount: 30,
    isArched: false,
    spreadImages: ['/hero_bg_2.jpg', '/hero_album.png', '/hero_bg_3.jpg', '/cinematic_bg.png', '/hero-album.png', '/luxury_album_dark.png'],
  },
  {
    id: 'comm-geneva-2025',
    coupleOrProject: 'Diya & Rohan',
    editionType: 'Linen Classic Layflat',
    year: '2025',
    coverSrc: '/hero_album.png',
    coverAlt: 'Diya and Rohan flush-mount layflat wedding album spread',
    formatSize: '12x36',
    spreadCount: 35,
    isArched: false,
    spreadImages: ['/hero_album.png', '/hero_bg_1.jpg', '/landscape_bg.png', '/hero_bg_2.jpg', '/luxury_album_dark.png', '/hero-album.png'],
  },
  {
    id: 'comm-jodhpur-2026',
    coupleOrProject: 'Sanya & Dev',
    editionType: 'Grand Folio Exhibition Box',
    year: '2026',
    coverSrc: '/hero_bg_3.jpg',
    coverAlt: 'Sanya and Dev exhibition monograph displayed inside arched passe-partout mask',
    formatSize: '14x40',
    spreadCount: 50,
    isArched: true,
    spreadImages: ['/hero_bg_3.jpg', '/cinematic_bg.png', '/hero_bg_1.jpg', '/hero_album.png', '/hero_bg_2.jpg', '/luxury_album_dark.png'],
  },
  {
    id: 'comm-mumbai-2025',
    coupleOrProject: 'Tara & Arjun',
    editionType: 'Alabaster Rag Keepsake',
    year: '2025',
    coverSrc: '/hero-album.png',
    coverAlt: 'Tara and Arjun cotton rag wedding monograph with gold foil titling',
    formatSize: '10x10',
    spreadCount: 25,
    isArched: false,
    spreadImages: ['/hero-album.png', '/hero_bg_2.jpg', '/hero_bg_1.jpg', '/hero_album.png', '/hero_bg_3.jpg', '/luxury_album_dark.png'],
  },
  {
    id: 'comm-goa-2025',
    coupleOrProject: 'Kavya & Siddharth',
    editionType: 'Atelier Signature Suite',
    year: '2025',
    coverSrc: '/cinematic_bg.png',
    coverAlt: 'Kavya and Siddharth panoramic linen wedding monograph spread',
    formatSize: '12x36',
    spreadCount: 40,
    isArched: false,
    spreadImages: ['/cinematic_bg.png', '/hero_bg_1.jpg', '/hero_bg_3.jpg', '/hero_album.png', '/hero-album.png', '/luxury_album_dark.png'],
  },
];

export function mergePortfolioCommissions(
  portfolioRows: readonly PortfolioItem[]
): SelectedCommissionItem[] {
  if (!portfolioRows || portfolioRows.length === 0) {
    return [...DEFAULT_SELECTED_COMMISSIONS];
  }

  return DEFAULT_SELECTED_COMMISSIONS.map((fallback, idx) => {
    const row = portfolioRows[idx];
    if (!row) return fallback;
    return {
      ...fallback,
      id: row.id || fallback.id,
      coupleOrProject: row.title || fallback.coupleOrProject,
      editionType: row.category ? `${row.category} Monograph` : fallback.editionType,
      coverSrc: row.image_url?.startsWith('/') ? row.image_url : fallback.coverSrc,
      coverAlt: row.description || fallback.coverAlt,
    };
  });
}

export const DEFAULT_EDITIONS_CATALOG: readonly EditionCatalogItem[] = [
  {
    id: 'linen-classic',
    title: 'Linen Classic',
    subtitle: 'Japanese book cloth over archival millboard',
    tier: 'basic',
    collection: 'classic',
    finish: 'matte',
    size: '12x18',
    sheets: 25,
    leadTimeDays: 10,
    startingPriceInr: 7200,
    coverSrc: '/hero_album.png',
    coverAlt: 'Linen Classic flush-mount wedding edition bound in woven book cloth',
    spreadImages: LOCAL_SPREAD_GALLERY,
    materialHighlight: '600 gsm Silk Matte',
  },
  {
    id: 'silk-velvet',
    title: 'Silk Velvet',
    subtitle: 'Soft-touch velvet laminate with continuous layflat',
    tier: 'standard',
    collection: 'classic',
    finish: 'velvet_matte',
    size: '12x36',
    sheets: 30,
    leadTimeDays: 12,
    startingPriceInr: 12300,
    coverSrc: '/hero_bg_2.jpg',
    coverAlt: 'Silk Velvet signature monograph spread on warm gallery stone',
    spreadImages: ['/hero_bg_2.jpg', '/hero_album.png', '/hero_bg_1.jpg', '/hero_bg_3.jpg', '/cinematic_bg.png', '/luxury_album_dark.png'],
    materialHighlight: '800 gsm Cotton Rag',
  },
  {
    id: 'collector-clamshell',
    title: 'Collector Clamshell',
    subtitle: 'Full-grain Italian leather spine inside rigid solander box',
    tier: 'premium',
    collection: 'luxe',
    finish: 'italian_leather',
    size: '12x36',
    sheets: 40,
    leadTimeDays: 14,
    startingPriceInr: 18400,
    coverSrc: '/luxury_album_dark.png',
    coverAlt: 'Collector Clamshell obsidian edition with debossed copper monogram',
    spreadImages: ['/luxury_album_dark.png', '/hero_bg_1.jpg', '/hero_album.png', '/cinematic_bg.png', '/hero_bg_2.jpg', '/hero-album.png'],
    materialHighlight: '850 gsm Archival Rag',
  },
  {
    id: 'grand-folio',
    title: 'Grand Folio',
    subtitle: 'Exhibition panoramic spreads crafted for heirloom suites',
    tier: 'premium',
    collection: 'luxe',
    finish: 'italian_leather',
    size: '14x40',
    sheets: 50,
    leadTimeDays: 16,
    startingPriceInr: 31000,
    coverSrc: '/cinematic_bg.png',
    coverAlt: 'Grand Folio 14x40 exhibition panoramic monograph cover',
    spreadImages: ['/cinematic_bg.png', '/hero_bg_3.jpg', '/luxury_album_dark.png', '/hero_bg_1.jpg', '/hero_album.png', '/hero_bg_2.jpg'],
    materialHighlight: '900 gsm Museum Baryta',
  },
  {
    id: 'alabaster-keepsake',
    title: 'Alabaster Keepsake',
    subtitle: 'Compact square monograph for intimate celebrations & parents',
    tier: 'basic',
    collection: 'classic',
    finish: 'matte',
    size: '10x10',
    sheets: 20,
    leadTimeDays: 9,
    startingPriceInr: 5600,
    coverSrc: '/hero-album.png',
    coverAlt: 'Alabaster Keepsake square wedding monograph in archival paper',
    spreadImages: ['/hero-album.png', '/hero_bg_2.jpg', '/hero_bg_3.jpg', '/hero_album.png', '/hero_bg_1.jpg', '/luxury_album_dark.png'],
    materialHighlight: '600 gsm Archival Cotton',
  },
];

export const DEFAULT_COMMISSION_TIERS: readonly CommissionTierPackage[] = [
  {
    id: 'tier-essential',
    name: 'Essential',
    subtitle: 'Refined archival bookbinding for intimate stories & studio deliveries.',
    tier: 'basic',
    collection: 'classic',
    finish: 'matte',
    size: '12x18',
    sheets: 25,
    basePriceInr: 7200,
    spreadSpec: '25 Spreads (50 Pages)',
    paperGsmSpec: '600 gsm Silk Matte Rag',
    clamshellSpec: 'Archival Linen Slipcase',
    revisionRounds: DESIGN_TIER_REVISIONS.basic,
  },
  {
    id: 'tier-atelier-signature',
    name: 'Atelier Signature',
    subtitle: 'Our flagship hand-bound wedding monograph balanced for full multi-day celebrations.',
    tier: 'standard',
    collection: 'classic',
    finish: 'velvet_matte',
    size: '12x36',
    sheets: 35,
    basePriceInr: 14350,
    badgeLabel: 'Most Commissioned',
    featured: true,
    spreadSpec: '35 Spreads (70 Pages)',
    paperGsmSpec: '800 gsm Museum Cotton Rag',
    clamshellSpec: 'Custom Foil Clamshell Box',
    revisionRounds: DESIGN_TIER_REVISIONS.standard,
  },
  {
    id: 'tier-heirloom-box-set',
    name: 'Heirloom Box Set',
    subtitle: 'Collector grand-format volume paired with dual parent monographs and brass die titling.',
    tier: 'premium',
    collection: 'luxe',
    finish: 'italian_leather',
    size: '14x40',
    sheets: 50,
    basePriceInr: 31000,
    spreadSpec: '50 Spreads (100 Pages)',
    paperGsmSpec: '900 gsm Museum Baryta',
    clamshellSpec: 'Solander Box + 2 Parent Copies',
    revisionRounds: DESIGN_TIER_REVISIONS.premium,
  },
];

export function resolveEditionStartingPrice(
  edition: EditionCatalogItem,
  rows?: readonly PricingRow[]
): number {
  if (!rows || rows.length === 0) return edition.startingPriceInr;
  const breakdown = calculateQuoteBreakdown([...rows], {
    tier: edition.tier,
    collection: edition.collection,
    finish: edition.finish,
    size: edition.size,
    sheetCount: edition.sheets,
  });
  return breakdown.estimatedTotal ?? edition.startingPriceInr;
}

export function resolveTierPackagePrice(
  pkg: CommissionTierPackage,
  rows?: readonly PricingRow[]
): number {
  if (!rows || rows.length === 0) return pkg.basePriceInr;
  const breakdown = calculateQuoteBreakdown([...rows], {
    tier: pkg.tier,
    collection: pkg.collection,
    finish: pkg.finish,
    size: pkg.size,
    sheetCount: pkg.sheets,
  });
  return breakdown.estimatedTotal ?? pkg.basePriceInr;
}

export function buildPricingHrefFromSpec(spec: {
  tier: string;
  collection: string;
  finish: string;
  size: string;
  sheets: number;
}): string {
  const params = new URLSearchParams({
    tier: spec.tier,
    collection: spec.collection,
    finish: spec.finish,
    size: spec.size,
    sheets: String(spec.sheets),
  });
  return `/pricing?${params.toString()}`;
}

export interface RibbonPlate {
  id: string;
  src: string;
  alt: string;
  plateCode: string;
  title: string;
  format: string;
}

export interface CraftRuleItem {
  index: string;
  title: string;
  description: string;
}

export interface DialKpiMetric {
  value: string;
  label: string;
  detail?: string;
}

export interface DialSpreadPlate {
  id: string;
  src: string;
  alt: string;
  label: string;
}

export const DEFAULT_RIBBON_PLATES: readonly RibbonPlate[] = [
  {
    id: 'plate-01',
    src: '/hero_bg_1.jpg',
    alt: 'Editorial wedding portrait spread mounted in archival obsidian linen cover',
    plateCode: 'PL. 01',
    title: 'Udaipur Twilight Edition',
    format: '12 × 36 in',
  },
  {
    id: 'plate-02',
    src: '/hero_bg_2.jpg',
    alt: 'Hand-bound bridal monograph resting on warm limestone studio plinth',
    plateCode: 'PL. 02',
    title: 'Jaipur Velvet Folio',
    format: '12 × 18 in',
  },
  {
    id: 'plate-03',
    src: '/hero_album.png',
    alt: 'Signature K flush-mount panoramic spread open at 180 degrees',
    plateCode: 'PL. 03',
    title: 'Lay-Flat Silk Spread',
    format: '14 × 40 in',
  },
  {
    id: 'plate-04',
    src: '/luxury_album_dark.png',
    alt: 'Obsidian linen heirloom monograph with debossed bronze spine titling',
    plateCode: 'PL. 04',
    title: 'Atelier Collector Box',
    format: '12 × 36 in',
  },
  {
    id: 'plate-05',
    src: '/hero-album.png',
    alt: 'Museum cotton rag fine-art wedding book embossed in antique gold foil',
    plateCode: 'PL. 05',
    title: 'Alabaster Rag Monograph',
    format: '10 × 10 in',
  },
  {
    id: 'plate-06',
    src: '/cinematic_bg.png',
    alt: 'Double-page fine art portrait spread calibrated for warm gallery tones',
    plateCode: 'PL. 06',
    title: 'Geneva Linen Suite',
    format: '12 × 36 in',
  },
  {
    id: 'plate-07',
    src: '/hero_bg_3.jpg',
    alt: 'Heirloom wedding detail printed on matte archival paper stock',
    plateCode: 'PL. 07',
    title: 'Botanical Passe-Partout',
    format: '12 × 18 in',
  },
];

export const DEFAULT_CRAFT_RULES: readonly CraftRuleItem[] = [
  {
    index: '01',
    title: 'Museum Print Color',
    description:
      '12-channel archival pigment calibration matched to museum cotton rag and silk fiber stocks for 100-year permanence.',
  },
  {
    index: '02',
    title: 'Lay-Flat Binding',
    description:
      'Zero-gutter continuous panoramic spreads scored by hand and cased inside rigid archival board covers.',
  },
  {
    index: '03',
    title: 'White-Glove Studio OS',
    description:
      'Dedicated digital proofing room with spread-level annotations, color sign-off, and tracked artisan dispatch.',
  },
];

export const DEFAULT_DIAL_SPREADS: readonly DialSpreadPlate[] = [
  {
    id: 'dial-01',
    src: '/hero_bg_2.jpg',
    alt: 'Vertical wedding portrait curated inside cotton passe-partout frame',
    label: 'Spread 04',
  },
  {
    id: 'dial-02',
    src: '/hero_album.png',
    alt: 'Hand-sewn signature binding spine edge detail',
    label: 'Spread 12',
  },
  {
    id: 'dial-03',
    src: '/luxury_album_dark.png',
    alt: 'Centered Signature K flagship linen monograph cover',
    label: 'Cover Plate',
  },
  {
    id: 'dial-04',
    src: '/hero_bg_3.jpg',
    alt: 'Warm natural-light editorial portrait spread',
    label: 'Spread 18',
  },
  {
    id: 'dial-05',
    src: '/hero-album.png',
    alt: 'Archival slipcase and metallic foil monogram stamp',
    label: 'Spread 26',
  },
];

export const DEFAULT_DIAL_KPIS: readonly DialKpiMetric[] = [
  {
    value: '14+',
    label: 'Years Binding',
    detail: 'Master Bindery Heritage',
  },
  {
    value: '680+',
    label: 'Editions Crafted',
    detail: 'Commissioned Globally',
  },
  {
    value: '99%',
    label: 'First-Proof Approval',
    detail: 'ICC Color Fidelity',
  },
  {
    value: '1:1',
    label: 'Dedicated Artisan',
    detail: 'Single-Maker Sign-Off',
  },
];

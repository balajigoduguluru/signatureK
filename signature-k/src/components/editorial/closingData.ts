export interface ClientReviewItem {
  id: string;
  source: string;
  quote: string;
  clientName: string;
  city: string;
  initials: string;
  rating: string;
}

export interface AtelierFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FLIPBOOK_PROOF_SPREADS: readonly string[] = [
  '/luxury_album_dark.png',
  '/hero_bg_1.jpg',
  '/hero_bg_2.jpg',
  '/hero_album.png',
  '/hero_bg_3.jpg',
  '/cinematic_bg.png',
];

export const CLIENT_VIGNETTES: readonly {
  id: string;
  src: string;
  alt: string;
  code: string;
}[] = [
  {
    id: 'vig-1',
    src: '/hero_bg_1.jpg',
    alt: 'Calibrated couple portrait spread vignette in warm evening light',
    code: 'PLATE 04',
  },
  {
    id: 'vig-2',
    src: '/hero_bg_2.jpg',
    alt: 'Archival linen cover embossing macro proof vignette',
    code: 'PLATE 12',
  },
  {
    id: 'vig-3',
    src: '/hero_bg_3.jpg',
    alt: 'Flush-mount continuous silk spread proof vignette',
    code: 'PLATE 18',
  },
  {
    id: 'vig-4',
    src: '/hero_album.png',
    alt: 'Collector box presentation vignette',
    code: 'PLATE 26',
  },
];

export const DEFAULT_CLIENT_REVIEWS: readonly ClientReviewItem[] = [
  {
    id: 'rev-1',
    source: 'Studio Partner',
    quote:
      'Skin tones hold identical warmth on cotton rag as they do on our calibrated EIZO monitors—clients notice immediately.',
    clientName: 'Rohan Malhotra',
    city: 'New Delhi',
    initials: 'RM',
    rating: '5.0',
  },
  {
    id: 'rev-2',
    source: 'Couple Commission',
    quote:
      'Reviewing every spread inside Studio OS felt effortless. The 12 × 36 linen clamshell feels like a museum art book.',
    clientName: 'Ananya & Vikram',
    city: 'Udaipur',
    initials: 'AV',
    rating: '5.0',
  },
  {
    id: 'rev-3',
    source: 'Atelier Partner',
    quote:
      'Zero gutter loss across panoramic ceremony spreads and crisp hand-turned corners across all thirty-two volumes we ordered.',
    clientName: 'Claire Beaumont',
    city: 'Geneva',
    initials: 'CB',
    rating: '4.9',
  },
  {
    id: 'rev-4',
    source: 'Couple Commission',
    quote:
      'Our custom brass monogram die and parent replica boxes arrived ahead of schedule in museum-grade archival casing.',
    clientName: 'Meera & Kabir',
    city: 'Jaipur',
    initials: 'MK',
    rating: '5.0',
  },
  {
    id: 'rev-5',
    source: 'Editorial Studio',
    quote:
      'Single-artisan sign-off makes all the difference—every darkroom tone stays deep without crushing veil shadow detail.',
    clientName: 'Vikramaditya Sen',
    city: 'Mumbai',
    initials: 'VS',
    rating: '5.0',
  },
  {
    id: 'rev-6',
    source: 'Couple Commission',
    quote:
      'Holding an 800 gsm cotton rag volume slows down the room in a way no digital gallery ever could.',
    clientName: 'Diya & Siddharth',
    city: 'Bengaluru',
    initials: 'DS',
    rating: '4.9',
  },
  {
    id: 'rev-7',
    source: 'Destination Studio',
    quote:
      'Predictable 13-day production SLAs let us promise heirloom delivery timelines with total confidence after every destination wedding.',
    clientName: 'Arjun Nair',
    city: 'Kochi',
    initials: 'AN',
    rating: '5.0',
  },
  {
    id: 'rev-8',
    source: 'Collector Edition',
    quote:
      'Three years later our ivory linen volume looks untouched—acid-free stocks and archival pigment inks justify every detail.',
    clientName: 'Nadia Kapoor',
    city: 'London',
    initials: 'NK',
    rating: '5.0',
  },
];

export const DEFAULT_ATELIER_FAQS: readonly AtelierFaqItem[] = [
  {
    id: 'faq-paper-permanence',
    question: 'What makes Signature K paper stocks museum-archival?',
    answer:
      'We print exclusively on acid-free, optical-brightener-free 600–900 gsm cotton rag and silk stocks paired with 12-channel archival pigment inks rated past 100 years without yellowing or dye fade.',
  },
  {
    id: 'faq-proofing-workflow',
    question: 'How does digital proofing inside Studio OS work before printing?',
    answer:
      'Once your RAW or curated files arrive, your assigned layout designer publishes an interactive Flipbook proof inside Client Portal. You can leave spread-level notes across 5–12 included revision rounds before signing off for press.',
  },
  {
    id: 'faq-turnaround',
    question: 'What is the typical production lead time from final proof sign-off?',
    answer:
      'Standard Linen Classic and Silk Velvet editions dispatch within 10–12 business days after proof approval. Grand Folio and Collector Clamshell sets require 14–16 business days to allow full 48-hour hydraulic press curing.',
  },
  {
    id: 'faq-shipping',
    question: 'Do you ship internationally to photography studios and couples?',
    answer:
      'Yes. Every volume ships globally in custom foam-suspended museum crates via insured express courier, with transparent INR or USD invoicing and live tracking inside your portal.',
  },
  {
    id: 'faq-retention',
    question: 'How long are uploaded high-resolution photography assets retained?',
    answer:
      'Client working drives remain active for 30 days after final volume delivery for reprints or parent replica orders, after which raw source files are permanently purged for client privacy.',
  },
];

export const EMAIL_CAPTURE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validatePrivateViewingEmail(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  if (!trimmed) {
    return 'Please enter an email address to request a private viewing.';
  }
  if (!EMAIL_CAPTURE_REGEX.test(trimmed)) {
    return 'Please enter a valid email address (e.g. studio@domain.com).';
  }
  return null;
}

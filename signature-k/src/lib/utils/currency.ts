// Currency and photography dimension formatting utilities

export type CurrencyCode = "INR" | "USD";
export type SizeUnit = "in" | "cm";

const DEFAULT_USD_PER_INR = 1 / 85;

function getUsdPerInr(): number {
  const raw =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_INR_TO_USD_RATE : undefined;
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_USD_PER_INR;
}

/**
 * Formats a number into Indian Rupees (INR).
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a number into US Dollars (USD).
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount < 100 ? 2 : 0,
  }).format(amount);
}

/**
 * Converts an INR base amount to the target currency.
 */
export function convertFromINR(amountInINR: number, currency: CurrencyCode): number {
  if (currency === "INR") return amountInINR;
  return amountInINR * getUsdPerInr();
}

/**
 * Converts and formats an INR base amount into the selected currency.
 */
export function formatPrice(amountInINR: number, currency: CurrencyCode): string {
  const converted = convertFromINR(amountInINR, currency);
  return currency === "USD" ? formatUSD(converted) : formatINR(converted);
}

function titleCase(value: string): string {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function formatCmNumber(inches: number): string {
  const cm = inches * 2.54;
  const rounded = Math.round(cm * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Formats photography album dimensions in Inches or Centimeters.
 * Handles formats like "12x36", "12 x 18", "10x10_inch", "12x36 in", or named tiers.
 */
export function formatAlbumSize(sizeValue: string, unit: SizeUnit): string {
  const normalized = sizeValue.trim();
  const dimMatch = normalized.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i);

  if (!dimMatch) {
    return titleCase(normalized);
  }

  const w = Number(dimMatch[1]);
  const h = Number(dimMatch[2]);
  if (!Number.isFinite(w) || !Number.isFinite(h)) {
    return titleCase(normalized);
  }

  const prefixMatch = normalized.slice(0, dimMatch.index ?? 0).trim();
  const suffixRaw = normalized
    .slice((dimMatch.index ?? 0) + dimMatch[0].length)
    .replace(/(?:^|[\s_-]+)(?:in|inch|inches|cm)(?=$|[\s_-]+)/gi, "")
    .replace(/^[_-\s]+|[_-\s]+$/g, "");

  const dimensions =
    unit === "cm"
      ? `${formatCmNumber(w)} × ${formatCmNumber(h)} cm`
      : `${w} × ${h} in`;

  return [prefixMatch ? titleCase(prefixMatch) : "", dimensions, suffixRaw ? titleCase(suffixRaw) : ""]
    .filter(Boolean)
    .join(" ");
}

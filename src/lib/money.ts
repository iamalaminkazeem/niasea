import { MARKETS, type MarketCode } from "./markets";

/** Prices are stored in minor units (kobo / cents / pence). */
export function formatMoney(minor: number, market: MarketCode): string {
  const m = MARKETS[market];
  return new Intl.NumberFormat(m.locale, { style: "currency", currency: m.currency }).format(minor / 100);
}

export function toMinor(input: FormDataEntryValue | null): number | null {
  if (input === null || String(input).trim() === "") return null;
  const n = Number(String(input).replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export function toMajor(minor: number | null | undefined): string {
  return minor == null ? "" : (minor / 100).toFixed(2);
}

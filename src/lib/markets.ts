import { cookies } from "next/headers";

export const MARKETS = {
  NG: { code: "NG", name: "Nigeria", currency: "NGN", symbol: "₦", locale: "en-NG" },
  US: { code: "US", name: "United States", currency: "USD", symbol: "$", locale: "en-US" },
  GB: { code: "GB", name: "United Kingdom", currency: "GBP", symbol: "£", locale: "en-GB" },
} as const;

export type MarketCode = keyof typeof MARKETS;
export const DEFAULT_MARKET: MarketCode = "NG"; // everyone starts in Nigeria; they can switch country in the header
export const MARKET_COOKIE = "niasea_market";
export const SUGGESTED_COOKIE = "niasea_suggested";

export function isMarket(v: unknown): v is MarketCode {
  return typeof v === "string" && v in MARKETS;
}

/** The market the customer has chosen (or the default). */
export async function getMarket(): Promise<MarketCode> {
  const c = (await cookies()).get(MARKET_COOKIE)?.value;
  return isMarket(c) ? c : DEFAULT_MARKET;
}

/** IP-based suggestion only; never forced on the customer. */
export async function getSuggestedMarket(): Promise<MarketCode | null> {
  const c = (await cookies()).get(SUGGESTED_COOKIE)?.value;
  return isMarket(c) ? c : null;
}

export async function hasChosenMarket(): Promise<boolean> {
  return isMarket((await cookies()).get(MARKET_COOKIE)?.value);
}
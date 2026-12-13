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

/**
 * Markets customers can use. Default: Nigeria only.
 * To open the UK and US later, set ENABLED_MARKETS=NG,US,GB in Vercel (and redeploy).
 */
export const ENABLED_MARKETS: MarketCode[] = (() => {
  const list = (process.env.ENABLED_MARKETS ?? "NG").split(",").map((s) => s.trim().toUpperCase()).filter(isMarket);
  return list.length ? list : [DEFAULT_MARKET];
})();
export const isEnabledMarket = (v: unknown): v is MarketCode => isMarket(v) && ENABLED_MARKETS.includes(v);

/** The market the customer has chosen (or the default). */
export async function getMarket(): Promise<MarketCode> {
  const c = (await cookies()).get(MARKET_COOKIE)?.value;
  return isEnabledMarket(c) ? c : ENABLED_MARKETS.includes(DEFAULT_MARKET) ? DEFAULT_MARKET : ENABLED_MARKETS[0];
}

/** IP-based suggestion only; never forced on the customer. */
export async function getSuggestedMarket(): Promise<MarketCode | null> {
  const c = (await cookies()).get(SUGGESTED_COOKIE)?.value;
  return isMarket(c) ? c : null;
}

export async function hasChosenMarket(): Promise<boolean> {
  return isMarket((await cookies()).get(MARKET_COOKIE)?.value);
}
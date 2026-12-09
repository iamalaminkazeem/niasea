import "server-only";
import { createAdminClient } from "./supabase/admin";
import type { MarketCode } from "./markets";
import { PICKUP, pickupAvailable } from "./pickup";

export type Totals = {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  couponError: string | null;
};

/** Shipping is configured by the admin in site_content key "shipping": {"NG":{"flat_minor":0},...} */
async function shippingFor(market: MarketCode): Promise<number> {
  const admin = createAdminClient();
  const { data } = await admin.from("site_content").select("value").eq("key", "shipping").maybeSingle();
  return Number((data?.value as any)?.[market]?.flat_minor ?? 0);
}

export async function computeTotals(market: MarketCode, subtotal: number, couponCode?: string | null, method: "delivery" | "pickup" = "delivery"): Promise<Totals> {
  const admin = createAdminClient();
  let discount = 0;
  let appliedCode: string | null = null;
  let couponError: string | null = null;

  if (couponCode) {
    const { data: c } = await admin.from("coupons").select("*").ilike("code", couponCode.trim()).maybeSingle();
    const now = Date.now();
    const currency = market === "NG" ? "NGN" : market === "US" ? "USD" : "GBP";
    if (!c || !c.is_active) couponError = "Invalid discount code";
    else if (c.starts_at && new Date(c.starts_at).getTime() > now) couponError = "Code not active yet";
    else if (c.expires_at && new Date(c.expires_at).getTime() < now) couponError = "Code has expired";
    else if (c.max_redemptions != null && c.redemption_count >= c.max_redemptions) couponError = "Code fully redeemed";
    else if (c.market_code && c.market_code !== market) couponError = "Code not valid in your country";
    else if (c.min_subtotal_minor && subtotal < c.min_subtotal_minor) couponError = "Order below minimum for this code";
    else if (c.amount_off_minor && c.currency_code !== currency) couponError = "Code not valid in your currency";
    else {
      discount = c.percent_off ? Math.floor((subtotal * c.percent_off) / 100) : Math.min(c.amount_off_minor, subtotal);
      appliedCode = c.code;
    }
  }

  const usePickup = method === "pickup" && pickupAvailable(market);
  const shipping = subtotal <= 0 ? 0 : usePickup ? PICKUP.feeMinor : await shippingFor(market);
  const { data: m } = await admin.from("markets").select("tax_rate_bps,tax_inclusive").eq("code", market).single();
  const taxable = Math.max(subtotal - discount, 0);
  const tax = m && !m.tax_inclusive ? Math.round((taxable * m.tax_rate_bps) / 10000) : 0;

  return { subtotal, discount, shipping, tax, total: taxable + shipping + tax, couponCode: appliedCode, couponError };
}
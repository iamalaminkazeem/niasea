import "server-only";
import { createAdminClient } from "./supabase/admin";
import type { MarketCode } from "./markets";
import { PICKUP, pickupAvailable } from "./pickup";
import { NG_STATES, stateKey } from "./ngStates";

export type Totals = {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  couponError: string | null;
  /** true while the delivery fee depends on a state the customer has not chosen yet */
  shippingPending: boolean;
};

/**
 * The Nigerian states we deliver to, as listed by the admin in "fee by state".
 * Returns null when no states are listed (then delivery is allowed everywhere at the standard fee).
 */
export async function servedNgStates(): Promise<string[] | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("site_content").select("value").eq("key", "shipping").maybeSingle();
  const states: Record<string, number> = (data?.value as any)?.NG?.states ?? {};
  if (Object.keys(states).length === 0) return null;
  return NG_STATES.filter((s) => stateKey(s) in states);
}

/**
 * Shipping is set by the admin in site_content key "shipping":
 * {"NG":{"flat_minor":0,"free_over_minor":0,"states":{"lagos":200000}}, "US":{...}, "GB":{...}}
 * A state not listed pays the flat fee. free_over_minor (if above 0) makes delivery free for bigger orders.
 */
async function shippingFor(market: MarketCode, orderValue: number, state?: string | null): Promise<{ amount: number; pending: boolean }> {
  const admin = createAdminClient();
  const { data } = await admin.from("site_content").select("value").eq("key", "shipping").maybeSingle();
  const cfg = (data?.value as any)?.[market] ?? {};
  const flat = Number(cfg.flat_minor ?? 0);
  const states: Record<string, number> = cfg.states ?? {};
  const free = Number(cfg.free_over_minor ?? 0);

  if (free > 0 && orderValue >= free) return { amount: 0, pending: false };
  if (market === "NG" && Object.keys(states).length > 0) {
    if (!state) return { amount: 0, pending: true };
    const fee = states[stateKey(state)];
    return { amount: Number(fee ?? flat), pending: false };
  }
  return { amount: flat, pending: false };
}

export async function computeTotals(market: MarketCode, subtotal: number, couponCode?: string | null, method: "delivery" | "pickup" = "delivery", state?: string | null): Promise<Totals> {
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
  let shipping = 0;
  let shippingPending = false;
  if (subtotal > 0) {
    if (usePickup) shipping = PICKUP.feeMinor;
    else {
      const s = await shippingFor(market, Math.max(subtotal - discount, 0), state);
      shipping = s.amount;
      shippingPending = s.pending;
    }
  }
  const { data: m } = await admin.from("markets").select("tax_rate_bps,tax_inclusive").eq("code", market).single();
  const taxable = Math.max(subtotal - discount, 0);
  const tax = m && !m.tax_inclusive ? Math.round((taxable * m.tax_rate_bps) / 10000) : 0;

  return { subtotal, discount, shipping, tax, total: taxable + shipping + tax, couponCode: appliedCode, couponError, shippingPending };
}
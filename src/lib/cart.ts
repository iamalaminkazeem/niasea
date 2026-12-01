import "server-only";
import { cookies } from "next/headers";
import { createAdminClient } from "./supabase/admin";
import type { MarketCode } from "./markets";

export const CART_COOKIE = "niasea_cart";
export type CartEntry = { v: string; q: number };

export async function readCart(): Promise<CartEntry[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => typeof e?.v === "string" && Number.isInteger(e?.q) && e.q > 0 && e.q <= 99)
      .slice(0, 50);
  } catch {
    return [];
  }
}

export async function writeCart(entries: CartEntry[]) {
  (await cookies()).set(CART_COOKIE, JSON.stringify(entries), {
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
}

export type CartLine = {
  variantId: string;
  productId: string;
  productName: string;
  slug: string;
  sku: string;
  variantLabel: string;
  imageUrl: string | null;
  quantity: number;
  unitPriceMinor: number | null;
  supplierId: string | null;
  problem: string | null; // set when the line cannot be bought in this market
};

/**
 * Re-prices every cart line from the database for the given market.
 * This is the source of truth; the cookie only stores variant ids and quantities.
 */
export async function loadCartLines(market: MarketCode): Promise<CartLine[]> {
  const entries = await readCart();
  if (!entries.length) return [];
  const admin = createAdminClient();
  const { data } = await admin
    .from("product_variants")
    .select(
      "id,sku,size,colour,style,material,stock_qty,track_inventory,stock_status,is_active," +
        "product:products(id,name,slug,status,preferred_supplier_id,product_images(display_url,is_featured,sort_order)," +
        "market_prices(variant_id,market_code,price_minor),market_availability(market_code,is_available))",
    )
    .in("id", entries.map((e) => e.v));

  const byId = new Map<string, any>((data as any[] | null)?.map((v) => [v.id, v]));
  const lines: CartLine[] = [];
  for (const e of entries) {
    const v = byId.get(e.v);
    if (!v || !v.product) continue;
    const p = v.product;
    const prices: any[] = p.market_prices ?? [];
    const price =
      prices.find((x) => x.market_code === market && x.variant_id === v.id) ??
      prices.find((x) => x.market_code === market && x.variant_id === null);
    const available = (p.market_availability ?? []).some((a: any) => a.market_code === market && a.is_available);
    const imgs = [...(p.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
    const img = imgs.find((i: any) => i.is_featured) ?? imgs[0];

    let problem: string | null = null;
    if (p.status !== "published" || !v.is_active) problem = "No longer available";
    else if (!available || !price) problem = "Not available in your selected country";
    else if (v.stock_status === "out_of_stock") problem = "Out of stock";
    else if (v.stock_status === "in_stock" && v.track_inventory && v.stock_qty < e.q)
      problem = v.stock_qty > 0 ? `Only ${v.stock_qty} left` : "Out of stock";

    lines.push({
      variantId: v.id,
      productId: p.id,
      productName: p.name,
      slug: p.slug,
      sku: v.sku,
      variantLabel: [v.size, v.colour, v.style, v.material].filter(Boolean).join(" / "),
      imageUrl: img?.display_url ?? null,
      quantity: e.q,
      unitPriceMinor: price?.price_minor ?? null,
      supplierId: p.preferred_supplier_id ?? null,
      problem,
    });
  }
  return lines;
}

export function subtotalOf(lines: CartLine[]) {
  return lines.reduce((s, l) => s + (l.unitPriceMinor ?? 0) * l.quantity, 0);
}

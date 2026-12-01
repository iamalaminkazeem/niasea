import "server-only";
import { createClient } from "./supabase/server";
import type { MarketCode } from "./markets";

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  imageAlt: string | null;
  priceMinor: number | null; // lowest price in the selected market
};

type Row = any;

function pickImage(images: Row[] | null) {
  const list = [...(images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return list.find((i) => i.is_featured) ?? list[0] ?? null;
}

function toCatalog(rows: Row[]): CatalogProduct[] {
  return rows.map((r) => {
    const img = pickImage(r.product_images);
    const prices: number[] = (r.market_prices ?? []).map((p: Row) => p.price_minor);
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      imageUrl: img?.display_url ?? null,
      imageAlt: img?.alt_text ?? r.name,
      priceMinor: prices.length ? Math.min(...prices) : null,
    };
  });
}

const SELECT =
  "id,slug,name,created_at,category_id,product_images(display_url,alt_text,is_featured,sort_order)," +
  "market_prices!inner(price_minor,market_code),market_availability!inner(market_code,is_available)";

export async function listProducts(opts: {
  market: MarketCode;
  q?: string;
  categoryId?: string;
  collectionId?: string;
  sort?: "new" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
  limit?: number;
}) {
  const supabase = await createClient();
  const pageSize = opts.pageSize ?? 24;
  const page = Math.max(1, opts.page ?? 1);

  let query = supabase
    .from("products")
    .select(SELECT, { count: "exact" })
    .eq("status", "published")
    .eq("market_prices.market_code", opts.market)
    .eq("market_availability.market_code", opts.market)
    .eq("market_availability.is_available", true);

  if (opts.categoryId) query = query.eq("category_id", opts.categoryId);
  if (opts.q) {
    const safe = opts.q.replace(/[%,()]/g, " ").trim();
    if (safe) query = query.or(`name.ilike.%${safe}%,description.ilike.%${safe}%,tags.cs.{${safe.toLowerCase()}}`);
  }
  if (opts.collectionId) {
    const { data } = await supabase.from("collection_products").select("product_id").eq("collection_id", opts.collectionId);
    const ids = (data ?? []).map((d) => d.product_id);
    if (!ids.length) return { products: [] as CatalogProduct[], total: 0, pageSize };
    query = query.in("id", ids);
  }

  query = query.order("created_at", { ascending: false });
  if (opts.limit) query = query.limit(opts.limit);
  else query = query.range((page - 1) * pageSize, page * pageSize - 1);

  const { data, count } = await query;
  let products = toCatalog((data as Row[]) ?? []);
  if (opts.sort === "price_asc") products.sort((a, b) => (a.priceMinor ?? 0) - (b.priceMinor ?? 0));
  if (opts.sort === "price_desc") products.sort((a, b) => (b.priceMinor ?? 0) - (a.priceMinor ?? 0));
  return { products, total: count ?? products.length, pageSize };
}

export async function getCategoryBySlug(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id,name,slug,description").eq("slug", slug).eq("is_active", true).maybeSingle();
  return data;
}

export async function getSiteContent<T = any>(key: string): Promise<T | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("site_content").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? null;
}

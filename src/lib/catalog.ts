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

export type ListOptions = {
  market: MarketCode;
  q?: string;
  categoryId?: string;
  collectionId?: string;
  sort?: "new" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
  limit?: number;
  // filters
  genders?: string[];
  ageGroups?: string[];
  sizes?: string[];
  colours?: string[];
  materials?: string[];
  minPriceMinor?: number;
  maxPriceMinor?: number;
  inStockOnly?: boolean;
};


/** Edit distance (typos): "sneekers" vs "sneakers" = 1. */
function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** True when every word typed matches some word of the product name, allowing small typos. */
function fuzzyMatches(name: string, q: string): boolean {
  const nameWords = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const qWords = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!qWords.length) return false;
  return qWords.every((qw) => {
    const allowed = qw.length >= 7 ? 2 : qw.length >= 4 ? 1 : 0;
    return nameWords.some((nw) => nw.startsWith(qw) || nw.includes(qw) || (allowed > 0 && editDistance(qw, nw.slice(0, qw.length + 1)) <= allowed) || (allowed > 0 && editDistance(qw, nw) <= allowed));
  });
}

export async function listProducts(opts: ListOptions): Promise<{ products: CatalogProduct[]; total: number; pageSize: number; fuzzy?: boolean }> {
  const supabase = await createClient();
  const pageSize = opts.pageSize ?? 24;
  const page = Math.max(1, opts.page ?? 1);

  const needVariants = !!(opts.sizes?.length || opts.colours?.length || opts.materials?.length || opts.inStockOnly);
  const select = SELECT + (needVariants ? ",product_variants!inner(size,colour,material,stock_status,stock_qty,is_active)" : "");

  let query = supabase
    .from("products")
    .select(select, { count: "exact" })
    .eq("status", "published")
    .eq("market_prices.market_code", opts.market)
    .eq("market_availability.market_code", opts.market)
    .eq("market_availability.is_available", true);

  if (opts.categoryId) query = query.eq("category_id", opts.categoryId);
  if (opts.genders?.length) query = query.in("gender", opts.genders);
  if (opts.ageGroups?.length) query = query.in("age_group", opts.ageGroups);
  if (opts.minPriceMinor != null) query = query.gte("market_prices.price_minor", opts.minPriceMinor);
  if (opts.maxPriceMinor != null) query = query.lte("market_prices.price_minor", opts.maxPriceMinor);

  if (needVariants) {
    query = query.eq("product_variants.is_active", true);
    if (opts.sizes?.length) query = query.in("product_variants.size", opts.sizes);
    if (opts.colours?.length) query = query.in("product_variants.colour", opts.colours);
    if (opts.materials?.length) query = query.in("product_variants.material", opts.materials);
    if (opts.inStockOnly) {
      query = query.eq("product_variants.stock_status", "in_stock").gt("product_variants.stock_qty", 0);
    }
  }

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

  // Nothing found for the typed words? Try again allowing spelling mistakes and word order.
  if (opts.q && page === 1 && !opts.limit && (count ?? (data ?? []).length) === 0) {
    const pool = await listProducts({ ...opts, q: undefined, limit: 300 });
    const close = pool.products.filter((p) => fuzzyMatches(p.name, opts.q!));
    if (close.length) {
      if (opts.sort === "price_asc") close.sort((a, b) => (a.priceMinor ?? 0) - (b.priceMinor ?? 0));
      if (opts.sort === "price_desc") close.sort((a, b) => (b.priceMinor ?? 0) - (a.priceMinor ?? 0));
      return { products: close.slice(0, pageSize), total: close.length, pageSize, fuzzy: true };
    }
  }

  const products = toCatalog((data as unknown as Row[]) ?? []);
  if (opts.sort === "price_asc") products.sort((a, b) => (a.priceMinor ?? 0) - (b.priceMinor ?? 0));
  if (opts.sort === "price_desc") products.sort((a, b) => (b.priceMinor ?? 0) - (a.priceMinor ?? 0));
  return { products, total: count ?? products.length, pageSize };
}

export type Facets = {
  sizes: string[];
  colours: string[];
  materials: string[];
  genders: string[];
  ageGroups: string[];
  minPriceMinor: number | null;
  maxPriceMinor: number | null;
};

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
function sortSizes(list: string[]) {
  return [...list].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.toUpperCase());
    const ib = SIZE_ORDER.indexOf(b.toUpperCase());
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    const na = parseFloat(a), nb = parseFloat(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
}

/** The filter options that actually exist for this market and category, so only applicable filters are shown. */
export async function getFacets(market: MarketCode, categoryId?: string): Promise<Facets> {
  const supabase = await createClient();
  let q = supabase
    .from("products")
    .select(
      "gender,age_group,product_variants(size,colour,material,is_active)," +
        "market_prices!inner(price_minor,market_code),market_availability!inner(market_code,is_available)",
    )
    .eq("status", "published")
    .eq("market_prices.market_code", market)
    .eq("market_availability.market_code", market)
    .eq("market_availability.is_available", true)
    .limit(500);
  if (categoryId) q = q.eq("category_id", categoryId);
  const { data } = await q;

  const sizes = new Set<string>(), colours = new Set<string>(), materials = new Set<string>();
  const genders = new Set<string>(), ageGroups = new Set<string>();
  let min: number | null = null, max: number | null = null;

  for (const p of ((data as unknown as Row[]) ?? [])) {
    if (p.gender) genders.add(p.gender);
    if (p.age_group) ageGroups.add(p.age_group);
    for (const v of p.product_variants ?? []) {
      if (!v.is_active) continue;
      if (v.size) sizes.add(v.size);
      if (v.colour) colours.add(v.colour);
      if (v.material) materials.add(v.material);
    }
    for (const pr of p.market_prices ?? []) {
      if (min === null || pr.price_minor < min) min = pr.price_minor;
      if (max === null || pr.price_minor > max) max = pr.price_minor;
    }
  }
  return {
    sizes: sortSizes([...sizes]),
    colours: [...colours].sort(),
    materials: [...materials].sort(),
    genders: [...genders].sort(),
    ageGroups: [...ageGroups].sort(),
    minPriceMinor: min,
    maxPriceMinor: max,
  };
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
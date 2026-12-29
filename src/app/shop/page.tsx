import Link from "next/link";
import type { Metadata } from "next";
import { getMarket, MARKETS } from "@/lib/markets";
import { getCategoryBySlug, getFacets, listProducts, type Facets } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined): string[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean);
const one = (v: string | string[] | undefined) => list(v)[0];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const toMinor = (v?: string) => {
  if (!v) return undefined;
  const n = Number(v.replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
};

type Selected = { size: string[]; colour: string[]; material: string[]; gender: string[]; age: string[]; min?: string; max?: string; stock: boolean };

function Checks({ title, name, options, selected, format }: { title: string; name: string; options: string[]; selected: string[]; format?: (s: string) => string }) {
  if (!options.length) return null;
  return (
    <div className="border-t border-taupe/30 py-3">
      <div className="mb-2 text-sm font-medium">{title}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="cursor-pointer">
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="peer sr-only" />
            <span className="inline-block border border-taupe px-3 py-1.5 text-sm peer-checked:border-charcoal peer-checked:bg-charcoal peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2">
              {format ? format(o) : o}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

function FilterForm({ facets, sel, keep, symbol, clearHref }: { facets: Facets; sel: Selected; keep: Record<string, string | undefined>; symbol: string; clearHref: string }) {
  return (
    <form action="/shop" className="text-sm">
      {Object.entries(keep).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
      <Checks title="Gender" name="gender" options={facets.genders} selected={sel.gender} format={cap} />
      <Checks title="Age group" name="age" options={facets.ageGroups} selected={sel.age} format={cap} />
      <Checks title="Size" name="size" options={facets.sizes} selected={sel.size} />
      <Checks title="Colour" name="colour" options={facets.colours} selected={sel.colour} />
      <Checks title="Material" name="material" options={facets.materials} selected={sel.material} />
      <div className="border-t border-taupe/30 py-3">
        <div className="mb-2 font-medium">Price ({symbol})</div>
        <div className="flex items-center gap-2">
          <input name="min" defaultValue={sel.min} inputMode="decimal" placeholder="Min" aria-label="Minimum price" className="input" />
          <span>–</span>
          <input name="max" defaultValue={sel.max} inputMode="decimal" placeholder="Max" aria-label="Maximum price" className="input" />
        </div>
      </div>
      <div className="border-t border-taupe/30 py-3">
        <label className="flex items-center gap-2"><input type="checkbox" name="stock" value="1" defaultChecked={sel.stock} /> In stock only</label>
      </div>
      <div className="flex gap-2 pt-1">
        <button className="btn flex-1">Apply filters</button>
        <Link href={clearHref} className="btn btn-outline">Clear</Link>
      </div>
    </form>
  );
}

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const supabase = await createClient();

  const q = one(sp.q);
  const categorySlug = one(sp.category);
  const category = categorySlug ? await getCategoryBySlug(categorySlug) : null;
  const sortParam = one(sp.sort);
  const sort = (["new", "price_asc", "price_desc"].includes(sortParam ?? "") ? sortParam : "new") as "new" | "price_asc" | "price_desc";
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);

  const sel: Selected = {
    size: list(sp.size), colour: list(sp.colour), material: list(sp.material),
    gender: list(sp.gender), age: list(sp.age), min: one(sp.min), max: one(sp.max), stock: one(sp.stock) === "1",
  };
  const activeCount = sel.size.length + sel.colour.length + sel.material.length + sel.gender.length + sel.age.length +
    (sel.min ? 1 : 0) + (sel.max ? 1 : 0) + (sel.stock ? 1 : 0);

  const [{ products, total, pageSize, fuzzy }, facets, { data: cats }] = await Promise.all([
    listProducts({
      market, q, categoryId: category?.id, sort, page,
      genders: sel.gender, ageGroups: sel.age, sizes: sel.size, colours: sel.colour, materials: sel.material,
      minPriceMinor: toMinor(sel.min), maxPriceMinor: toMinor(sel.max), inStockOnly: sel.stock,
    }),
    getFacets(market, category?.id),
    supabase.from("categories").select("name,slug").eq("is_active", true).is("parent_id", null).order("sort_order"),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  // Build links that keep every current search and filter value
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (k === "page" || k in over) continue;
      list(v).forEach((x) => p.append(k, x));
    }
    for (const [k, v] of Object.entries(over)) if (v) p.set(k, v);
    const s = p.toString();
    return `/shop${s ? `?${s}` : ""}`;
  };
  const clearHref = `/shop${(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (categorySlug) p.set("category", categorySlug);
    if (sortParam) p.set("sort", sortParam);
    const s = p.toString();
    return s ? `?${s}` : "";
  })()}`;

  const chip = (active: boolean) => `shrink-0 whitespace-nowrap border px-4 py-2 ${active ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`;
  const hasFacets = facets.genders.length || facets.ageGroups.length || facets.sizes.length || facets.colours.length || facets.materials.length || facets.maxPriceMinor !== null;
  const keep = { q, category: categorySlug, sort: sortParam };
  const form = <FilterForm facets={facets} sel={sel} keep={keep} symbol={MARKETS[market].symbol} clearHref={clearHref} />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <h1 className="text-3xl md:text-4xl">{category?.name ?? (q ? `Results for “${q}”` : "All products")}</h1>
      {category?.description && <p className="mt-2 text-taupe">{category.description}</p>}
      <p className="mt-1 text-sm text-taupe">{fuzzy ? `No exact match for “${q}”. Showing close matches: ` : ""}{total} product{total === 1 ? "" : "s"}</p>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 text-sm md:mx-0 md:flex-wrap md:px-0">
        <Link href={href({ category: undefined })} className={chip(!categorySlug)}>All</Link>
        {cats?.map((c) => <Link key={c.slug} href={href({ category: c.slug })} className={chip(categorySlug === c.slug)}>{c.name}</Link>)}
      </div>

      <form action="/shop" className="mt-4 grid grid-cols-[1fr_auto] gap-2 md:flex md:flex-wrap">
        {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
        {([["size", sel.size], ["colour", sel.colour], ["material", sel.material], ["gender", sel.gender], ["age", sel.age]] as const).flatMap(([k, vals]) => vals.map((v) => <input key={`${k}-${v}`} type="hidden" name={k} value={v} />))}
        {sel.min && <input type="hidden" name="min" value={sel.min} />}
        {sel.max && <input type="hidden" name="max" value={sel.max} />}
        {sel.stock && <input type="hidden" name="stock" value="1" />}
        <input name="q" defaultValue={q} placeholder="Search products" className="input col-span-2 md:col-span-1 md:w-72" aria-label="Search" />
        <select name="sort" defaultValue={sort} className="input md:w-auto" aria-label="Sort">
          <option value="new">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn">Apply</button>
      </form>

      <div className="mt-6 md:grid md:grid-cols-[230px_1fr] md:gap-8">
        {hasFacets ? (
          <>
            {/* Phone: collapsible filters */}
            <details className="mb-6 border border-taupe/40 bg-white p-4 md:hidden" open={activeCount > 0}>
              <summary className="cursor-pointer text-sm font-medium">Filters{activeCount > 0 ? ` (${activeCount} active)` : ""}</summary>
              <div className="mt-2">{form}</div>
            </details>
            {/* Desktop: sidebar */}
            <aside className="hidden md:block"><h2 className="mb-1 text-xl">Filters</h2>{form}</aside>
          </>
        ) : <div className="hidden md:block" />}

        <div>
          {products.length === 0 ? (
            <p className="mt-10 text-center text-taupe">
              {activeCount > 0 || q ? "No products match your search or filters." : `No products available in ${MARKETS[market].name} yet.`}
              {activeCount > 0 && <> <Link href={clearHref} className="underline">Clear filters</Link></>}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
              {products.map((p) => <ProductCard key={p.id} p={p} market={market} />)}
            </div>
          )}

          {pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2 text-sm">
              {page > 1 && <Link className="btn btn-outline" href={href({ page: String(page - 1) })}>Previous</Link>}
              <span className="px-2">Page {page} of {pages}</span>
              {page < pages && <Link className="btn btn-outline" href={href({ page: String(page + 1) })}>Next</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
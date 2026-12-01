import Link from "next/link";
import type { Metadata } from "next";
import { getMarket } from "@/lib/markets";
import { getCategoryBySlug, listProducts } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };
export const dynamic = "force-dynamic";

type SP = { q?: string; category?: string; sort?: string; page?: string };

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const supabase = await createClient();
  const category = sp.category ? await getCategoryBySlug(sp.category) : null;
  const sort = (["new", "price_asc", "price_desc"].includes(sp.sort ?? "") ? sp.sort : "new") as "new" | "price_asc" | "price_desc";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const { products, total, pageSize } = await listProducts({ market, q: sp.q, categoryId: category?.id, sort, page });
  const { data: cats } = await supabase.from("categories").select("name,slug").eq("is_active", true).is("parent_id", null).order("sort_order");
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: sp.q, category: sp.category, sort: sp.sort, page: undefined as string | undefined, ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/shop${s ? `?${s}` : ""}`;
  };

  const chip = (active: boolean) =>
    `shrink-0 whitespace-nowrap border px-4 py-2 ${active ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <h1 className="text-3xl md:text-4xl">{category?.name ?? (sp.q ? `Results for “${sp.q}”` : "All products")}</h1>
      {category?.description && <p className="mt-2 text-taupe">{category.description}</p>}
      <p className="mt-1 text-sm text-taupe">{total} product{total === 1 ? "" : "s"}</p>

      {/* Categories: one scrollable row on phones, wrapping on larger screens */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 text-sm md:mx-0 md:flex-wrap md:px-0">
        <Link href={qs({ category: undefined })} className={chip(!sp.category)}>All</Link>
        {cats?.map((c) => (
          <Link key={c.slug} href={qs({ category: c.slug })} className={chip(sp.category === c.slug)}>{c.name}</Link>
        ))}
      </div>

      <form action="/shop" className="mt-4 grid grid-cols-[1fr_auto] gap-2 md:flex md:flex-wrap">
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        <input name="q" defaultValue={sp.q} placeholder="Search products" className="input col-span-2 md:col-span-1 md:w-72" aria-label="Search" />
        <select name="sort" defaultValue={sort} className="input md:w-auto" aria-label="Sort">
          <option value="new">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn">Apply</button>
      </form>

      {products.length === 0 ? (
        <p className="mt-16 text-center text-taupe">
          No products available in {market === "NG" ? "Nigeria" : market === "US" ? "the United States" : "the United Kingdom"} yet.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 md:mt-8 md:grid-cols-4 md:gap-4">
          {products.map((p) => <ProductCard key={p.id} p={p} market={market} />)}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2 text-sm">
          {page > 1 && <Link className="btn btn-outline" href={qs({ page: String(page - 1) })}>Previous</Link>}
          <span className="px-2">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-outline" href={qs({ page: String(page + 1) })}>Next</Link>}
        </div>
      )}
    </div>
  );
}
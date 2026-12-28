import Link from "next/link";
import { getMarket } from "@/lib/markets";
import { getCategoryBySlug, getSiteContent, listProducts } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import RecentlyViewed from "@/components/RecentlyViewed";
import ProductCard from "@/components/ProductCard";
import ProtectedImage from "@/components/ProtectedImage";
import { subscribeNewsletter } from "./actions/misc";

export const dynamic = "force-dynamic";

const SHOP_BY = [
  { label: "Women", slug: "womens-clothing" },
  { label: "Men", slug: "mens-clothing" },
  { label: "Kids", slug: "childrens-clothing" },
  { label: "Baby", slug: "baby-clothing-and-accessories" },
  { label: "Accessories", slug: "bags-and-accessories" },
];

async function Section({ title, products, market, href }: { title: string; products: any[]; market: any; href: string }) {
  if (!products.length) return null;
  return (
    <section className="mx-auto mt-16 max-w-7xl px-4">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-3xl">{title}</h2>
        <Link href={href} className="text-sm underline">View all</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} p={p} market={market} />)}
      </div>
    </section>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ newsletter?: string }> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const supabase = await createClient();

  const { data: tileRows } = await supabase.from("categories").select("slug,image_url").in("slug", SHOP_BY.map((c) => c.slug)).eq("is_active", true);
  const tileImages = new Map((tileRows ?? []).filter((r) => r.image_url).map((r) => [r.slug, r.image_url as string]));

  const hero = (await getSiteContent<{ headline?: string; message?: string; image?: string; button_label?: string; button_href?: string }>("hero")) ?? {};
  const [arrivals, everyday, premium] = await Promise.all([
    listProducts({ market, limit: 8 }),
    (async () => {
      const c = await getCategoryBySlug("affordable-everyday-fashion");
      return c ? listProducts({ market, categoryId: c.id, limit: 4 }) : { products: [] };
    })(),
    (async () => {
      const c = await getCategoryBySlug("luxury-fashion");
      return c ? listProducts({ market, categoryId: c.id, limit: 4 }) : { products: [] };
    })(),
  ]);
  const { data: collections } = await supabase
    .from("collections").select("title,slug,banner_url,description")
    .eq("is_published", true).eq("is_featured", true).order("sort_order").limit(3);

  return (
    <>
      <section className="relative bg-white">
        <div className="mx-auto grid max-w-7xl items-center md:grid-cols-2">
          <div className="px-4 py-16 md:px-10">
            <h1 className="text-5xl leading-tight md:text-7xl">{hero.headline ?? "Style Within Reach"}</h1>
            <p className="mt-4 max-w-md text-taupe">
              {hero.message ?? "Curated fashion for every style and budget, delivered across Nigeria, the United States and the United Kingdom."}
            </p>
            <Link href={hero.button_href ?? "/shop"} className="btn mt-8">{hero.button_label ?? "Shop Now"}</Link>
          </div>
          <ProtectedImage src={hero.image ?? null} alt="NIASEA campaign" priority sizes="50vw" className="aspect-[4/5] bg-ivory md:aspect-auto md:h-[560px]" />
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4">
        <h2 className="mb-6 text-3xl">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {SHOP_BY.map((c) => {
            const img = tileImages.get(c.slug);
            return img ? (
              <Link key={c.slug} href={`/shop?category=${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-white">
                <ProtectedImage src={img} alt={c.label} sizes="(min-width:768px) 20vw, 50vw" className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-16 font-serif text-xl text-white">{c.label}</div>
              </Link>
            ) : (
              <Link key={c.slug} href={`/shop?category=${c.slug}`} className="flex aspect-[3/4] items-end bg-white p-4 text-xl font-serif hover:opacity-90">
                {c.label}
              </Link>
            );
          })}
        </div>
      </section>

      <Section title="New arrivals" products={arrivals.products} market={market} href="/shop" />

      {!!collections?.length && (
        <section className="mx-auto mt-16 max-w-7xl px-4">
          <h2 className="mb-6 text-3xl">Featured collections</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {collections.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className="block bg-white">
                <ProtectedImage src={c.banner_url} alt={c.title} className="aspect-[4/3]" sizes="33vw" />
                <div className="p-4 font-serif text-xl">{c.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Section title="Everyday essentials" products={everyday.products} market={market} href="/shop?category=affordable-everyday-fashion" />
      <Section title="Premium finds" products={premium.products} market={market} href="/shop?category=luxury-fashion" />

      <RecentlyViewed />

      <section className="mx-auto mt-24 max-w-3xl px-4 text-center">
        <h2 className="text-4xl">Fashion that is within reach</h2>
        <p className="mt-4 text-taupe">
          NIASEA is an international fashion destination built around accessibility, personal style and convenient shopping.
        </p>
      </section>

      <section className="mx-auto mt-16 grid max-w-7xl gap-6 px-4 text-center md:grid-cols-3">
        {[
          ["Pay securely online", "Every order is paid in full before it is processed."],
          ["Local prices", "Prices are set for Nigeria, the United States and the United Kingdom."],
          ["Curated selection", "Budget, mid-range and premium styles chosen by NIASEA."],
        ].map(([t, d]) => (
          <div key={t} className="bg-white p-6"><div className="font-serif text-xl">{t}</div><p className="mt-2 text-sm text-taupe">{d}</p></div>
        ))}
      </section>

      <section id="newsletter" className="mx-auto mt-16 max-w-xl px-4 text-center">
        <h2 className="text-3xl">Stay in the loop</h2>
        <form action={subscribeNewsletter} className="mt-4 flex gap-2">
          <input name="email" type="email" required placeholder="Your email" className="input" aria-label="Email" />
          <button className="btn">Subscribe</button>
        </form>
        {sp.newsletter === "ok" && <p className="mt-2 text-sm">Thank you for subscribing.</p>}
        {sp.newsletter === "invalid" && <p className="mt-2 text-sm text-red-700">Please enter a valid email.</p>}
      </section>
    </>
  );
}
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMarket, MARKETS } from "@/lib/markets";
import { formatMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { getSiteContent, listProducts } from "@/lib/catalog";
import { getUser } from "@/lib/auth";
import ProtectedImage from "@/components/ProtectedImage";
import { ikUrl } from "@/lib/ikurl";
import RecentlyViewed from "@/components/RecentlyViewed";
import ShareButton from "@/components/ShareButton";
import QuantityInput from "@/components/QuantityInput";
import ProductCard from "@/components/ProductCard";
import { addToCart } from "@/app/actions/cart";
import { toggleWishlist } from "@/app/actions/misc";
import Reviews from "@/components/Reviews";
import { subscribeStockAlert } from "@/app/actions/stockAlerts";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*,product_images(display_url,alt_text,sort_order,is_featured),product_variants(*),market_prices(*),market_availability(*)")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  return data as any;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return {};
  const img = [...(p.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.display_url;
  return {
    title: p.name,
    description: p.short_description ?? undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.short_description ?? undefined, images: img ? [ikUrl(img, 1200)] : undefined },
  };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ alert?: string; review?: string }> }) {
  const { slug } = await params;
  const { alert, review } = await searchParams;
  const p = await load(slug);
  if (!p) notFound();
  const market = await getMarket();
  const user = await getUser();
  const supabase = await createClient();

  const images = [...(p.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
  const available = (p.market_availability ?? []).some((a: any) => a.market_code === market && a.is_available);
  const priceFor = (variantId: string) =>
    (p.market_prices ?? []).find((x: any) => x.market_code === market && x.variant_id === variantId) ??
    (p.market_prices ?? []).find((x: any) => x.market_code === market && x.variant_id === null);

  const variants = (p.product_variants ?? []).filter((v: any) => v.is_active).map((v: any) => {
    const price = priceFor(v.id);
    const inStock = v.stock_status === "preorder" || (v.stock_status === "in_stock" && (!v.track_inventory || v.stock_qty > 0));
    return { ...v, price, orderable: available && !!price && inStock, label: [v.size, v.colour, v.style, v.material].filter(Boolean).join(" / ") || "Standard" };
  });
  const first = variants.find((v: any) => v.orderable) ?? variants[0];

  const related = p.category_id ? (await listProducts({ market, categoryId: p.category_id, limit: 5 })).products.filter((x) => x.id !== p.id).slice(0, 4) : [];
  const returnsInfo = await getSiteContent<{ text?: string }>("returns_info");
  const shippingInfo = await getSiteContent<{ text?: string }>("shipping_info");
  const { data: wish } = user ? await supabase.from("wishlists").select("product_id").eq("user_id", user.id).eq("product_id", p.id).maybeSingle() : { data: null };

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku,
    description: p.short_description ?? p.description ?? undefined,
    image: images.map((i: any) => i.display_url).filter(Boolean),
    ...(first?.price && available ? {
      offers: {
        "@type": "Offer", priceCurrency: MARKETS[market].currency, price: (first.price.price_minor / 100).toFixed(2),
        availability: first.orderable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://niasea.com"}/product/${p.slug}`,
      },
    } : {}),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-28 md:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="grid gap-10 md:grid-cols-2">
        <div className="grid grid-cols-2 gap-2">
          {images.length === 0 && <ProtectedImage src={null} alt={p.name} className="col-span-2 aspect-[3/4] bg-white" />}
          {images.map((img: any, i: number) => (
            <ProtectedImage key={i} src={img.display_url} alt={img.alt_text ?? p.name} priority={i === 0} sizes="(min-width:768px) 25vw, 50vw"
              className={`${i === 0 ? "col-span-2" : ""} aspect-[3/4] bg-white`} />
          ))}
        </div>

        <div>
          <h1 className="text-4xl">{p.name}</h1>
          {first?.price && available && <p className="mt-2 text-xl">{formatMoney(first.price.price_minor, market)}</p>}
          {p.short_description && <p className="mt-4 text-taupe">{p.short_description}</p>}

          {!available ? (
            <p className="mt-6 bg-white p-4 text-sm">This product is not available in {MARKETS[market].name}. Change country in the header to see where it is sold.</p>
          ) : (
            <form id="cart-form" action={addToCart} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="variantId">Option</label>
                <select id="variantId" name="variantId" className="input" defaultValue={first?.id}>
                  {variants.map((v: any) => (
                    <option key={v.id} value={v.id} disabled={!v.orderable}>
                      {v.label}{v.price ? ` — ${formatMoney(v.price.price_minor, market)}` : ""}{!v.orderable ? " (unavailable)" : v.stock_status === "preorder" ? " (pre-order)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="quantity">Quantity</label>
                <QuantityInput />
              </div>
              <button className="btn hidden w-full md:block" disabled={!variants.some((v: any) => v.orderable)}>
                {variants.some((v: any) => v.orderable) ? "Add to Cart" : "Currently unavailable"}
              </button>
            </form>
          )}

          {available && (
            <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-taupe/30 bg-ivory px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
              {first?.price && <span className="shrink-0 font-medium">{formatMoney(first.price.price_minor, market)}</span>}
              <button type="submit" form="cart-form" className="btn flex-1" disabled={!variants.some((v: any) => v.orderable)}>
                {variants.some((v: any) => v.orderable) ? "Add to Cart" : "Currently unavailable"}
              </button>
            </div>
          )}

          {available && variants.some((v: any) => !v.orderable && v.stock_status !== "preorder" && !!v.price) && (
            <form id="stock-alert" action={subscribeStockAlert} className="mt-4 space-y-2 bg-white p-4 text-sm">
              <div className="font-medium">Email me when it&apos;s back</div>
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="slug" value={p.slug} />
              <select name="variantId" className="input" aria-label="Option" defaultValue={variants.find((v: any) => !v.orderable && !!v.price)?.id}>
                {variants.filter((v: any) => !v.orderable && !!v.price).map((v: any) => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
              <input name="email" type="email" required defaultValue={user?.email ?? ""} placeholder="Your email" className="input" aria-label="Email" />
              <button className="btn btn-outline w-full">Notify me</button>
              {alert === "ok" && <p className="text-green-700">Done. We&apos;ll email you once when it is back in stock.</p>}
              {alert === "invalid" && <p className="text-red-700">Please enter a valid email address.</p>}
              {alert === "error" && <p className="text-red-700">Something went wrong. Please try again.</p>}
            </form>
          )}

          <form action={toggleWishlist} className="mt-3">
            <input type="hidden" name="productId" value={p.id} />
            <input type="hidden" name="slug" value={p.slug} />
            <button className="btn btn-outline w-full">{wish ? "Remove from wishlist" : "Add to wishlist"}</button>
          </form>

          <ShareButton title={`${p.name} | NIASEA`} text={`Check out ${p.name} on NIASEA`} />

          {p.description && <div className="mt-8 whitespace-pre-line text-sm leading-relaxed">{p.description}</div>}

          <div className="mt-8 space-y-3 text-sm">
            <details className="bg-white p-4"><summary className="cursor-pointer">Shipping</summary>
              <p className="mt-2 text-taupe">{shippingInfo?.text ?? "Shipping cost and delivery time are shown at checkout for your country."}{p.processing_days != null ? ` Estimated processing time: ${p.processing_days} day(s).` : ""}</p></details>
            <details className="bg-white p-4"><summary className="cursor-pointer">Returns</summary>
              <p className="mt-2 text-taupe">{returnsInfo?.text ?? "Return requests can be submitted from your account."}</p></details>
          </div>
        </div>
      </div>

      <Reviews productId={p.id} slug={p.slug} user={user} notice={review} />

      <RecentlyViewed current={{ slug: p.slug, name: p.name, image: images[0]?.display_url ?? null, price: first?.price && available ? formatMoney(first.price.price_minor, market) : null }} />

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-3xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} market={market} />)}</div>
        </section>
      )}
    </div>
  );
}
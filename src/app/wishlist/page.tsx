import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getMarket, MARKETS } from "@/lib/markets";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import ProtectedImage from "@/components/ProtectedImage";
import { toggleWishlist } from "../actions/misc";

export const metadata = { title: "Wishlist", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Wishlist() {
  const user = await getUser();
  if (!user) redirect("/login?next=/wishlist");
  const market = await getMarket();
  const supabase = await createClient();
  const { data } = await supabase
    .from("wishlists")
    .select("created_at,product:products(id,slug,name,status,product_images(display_url,alt_text,is_featured,sort_order),market_prices(price_minor,market_code),market_availability(market_code,is_available))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const items = ((data ?? []) as any[])
    .map((w) => w.product)
    .filter((p) => p && p.status === "published")
    .map((p) => {
      const imgs = [...(p.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
      const img = imgs.find((i: any) => i.is_featured) ?? imgs[0];
      const prices = (p.market_prices ?? []).filter((x: any) => x.market_code === market).map((x: any) => x.price_minor);
      const available = (p.market_availability ?? []).some((a: any) => a.market_code === market && a.is_available);
      return { id: p.id, slug: p.slug, name: p.name, img, price: prices.length ? Math.min(...prices) : null, available: available && prices.length > 0 };
    });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <h1 className="text-3xl md:text-4xl">Wishlist</h1>
      <p className="mt-1 text-sm text-taupe">{items.length} saved item{items.length === 1 ? "" : "s"}</p>
      {items.length === 0 ? (
        <div className="mt-10 text-center">
          <p className="text-taupe">Nothing saved yet. Tap “Add to wishlist” on any product.</p>
          <Link href="/shop" className="btn mt-4">Browse the shop</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {items.map((p) => (
            <div key={p.id}>
              <Link href={`/product/${p.slug}`} className="group block">
                <ProtectedImage src={p.img?.display_url ?? null} alt={p.img?.alt_text ?? p.name} className="aspect-[3/4] bg-white transition-opacity group-hover:opacity-90" />
                <div className="mt-3 text-sm">
                  <div className="truncate">{p.name}</div>
                  <div className="text-taupe">{p.available && p.price != null ? formatMoney(p.price, market) : `Not available in ${MARKETS[market].name}`}</div>
                </div>
              </Link>
              <form action={toggleWishlist} className="mt-2">
                <input type="hidden" name="productId" value={p.id} />
                <input type="hidden" name="slug" value={p.slug} />
                <input type="hidden" name="back" value="/wishlist" />
                <button className="text-sm underline">Remove</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
import Link from "next/link";
import { getMarket } from "@/lib/markets";
import { formatMoney } from "@/lib/money";
import { loadCartLines, subtotalOf } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import ProtectedImage from "@/components/ProtectedImage";
import { applyCoupon, removeFromCart, updateCartQty } from "../actions/cart";

export const metadata = { title: "Cart" };
export const dynamic = "force-dynamic";

export default async function CartPage({ searchParams }: { searchParams: Promise<{ code?: string; error?: string }> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const lines = await loadCartLines(market);
  const subtotal = subtotalOf(lines.filter((l) => !l.problem));
  const totals = await computeTotals(market, subtotal, sp.code);
  const blocked = lines.some((l) => l.problem);

  if (!lines.length) {
    return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="text-4xl">Your cart is empty</h1><Link href="/shop" className="btn mt-6">Continue shopping</Link></div>;
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1fr_340px]">
      <div>
        <h1 className="mb-6 text-4xl">Cart</h1>
        {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
        <ul className="divide-y divide-taupe/30">
          {lines.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-4">
              <ProtectedImage src={l.imageUrl} alt={l.productName} className="h-28 w-24 shrink-0 bg-white" sizes="96px" />
              <div className="flex-1 text-sm">
                <Link href={`/product/${l.slug}`} className="font-medium">{l.productName}</Link>
                {l.variantLabel && <div className="text-taupe">{l.variantLabel}</div>}
                {l.unitPriceMinor != null && <div>{formatMoney(l.unitPriceMinor, market)}</div>}
                {l.problem && <div className="mt-1 text-red-700">{l.problem}. Remove it to continue.</div>}
                <div className="mt-3 flex items-center gap-3">
                  <form action={updateCartQty} className="flex items-center gap-2">
                    <input type="hidden" name="variantId" value={l.variantId} />
                    <input name="quantity" type="number" min={1} max={99} defaultValue={l.quantity} className="input w-20" aria-label="Quantity" />
                    <button className="underline">Update</button>
                  </form>
                  <form action={removeFromCart}><input type="hidden" name="variantId" value={l.variantId} /><button className="underline">Remove</button></form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="h-fit bg-white p-6 text-sm">
        <form action={applyCoupon} className="mb-4 flex gap-2">
          <input name="code" defaultValue={sp.code} placeholder="Discount code" className="input" aria-label="Discount code" />
          <button className="btn btn-outline">Apply</button>
        </form>
        {totals.couponError && <p className="mb-3 text-red-700">{totals.couponError}</p>}
        <dl className="space-y-2">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal, market)}</dd></div>
          {totals.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatMoney(totals.discount, market)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{totals.shippingPending ? "Calculated at checkout" : formatMoney(totals.shipping, market)}</dd></div>
          {totals.tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{formatMoney(totals.tax, market)}</dd></div>}
          <div className="flex justify-between border-t border-taupe/30 pt-2 text-base font-medium"><dt>Total</dt><dd>{formatMoney(totals.total, market)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-taupe">Payment is taken in full online. We do not offer pay on delivery.</p>
        {blocked ? (
          <p className="mt-4 text-red-700">Remove unavailable items to check out.</p>
        ) : (
          <Link href={`/checkout${totals.couponCode ? `?code=${encodeURIComponent(totals.couponCode)}` : ""}`} className="btn mt-4 block">Checkout</Link>
        )}
      </aside>
    </div>
  );
}
import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/auth";
import { MARKETS, type MarketCode } from "@/lib/markets";
import { formatMoney } from "@/lib/money";
import OrderTimeline, { statusLabel } from "@/components/OrderTimeline";
import { PICKUP_STEPS, pickupAddressText, isPickupOrder } from "@/lib/pickup";
import PrintButton from "@/components/PrintButton";
import { cancelOrder } from "@/app/actions/orders";

export const metadata = { title: "Order status", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ token?: string; pending?: string }>;
}) {
  const { number } = await params;
  const sp = await searchParams;
  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("*,order_items(*),shipments(carrier,tracking_number,tracking_url)")
    .eq("order_number", number)
    .maybeSingle();
  if (!o) notFound();

  const user = await getUser();
  const tokenOk = sp.token && createHash("sha256").update(sp.token).digest("hex") === o.guest_access_token_hash;
  if (!(user && o.user_id === user.id) && !tokenOk) notFound();

  const market = o.market_code as MarketCode;
  const m = (n: number) => formatMoney(n, market);
  const addr = o.shipping_address ?? {};
  const paid = ["paid", "partially_refunded"].includes(o.payment_status);
  const pickup = isPickupOrder(o);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl">Order {o.order_number}</h1>
          <p className="mt-1 text-sm text-taupe">
            Placed {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            {" · "}{statusLabel(o.status, pickup)}
          </p>
        </div>
        <PrintButton />
      </div>

      {sp.pending && !paid && (
        <p className="mt-4 bg-white p-3 text-sm">We are still waiting for your payment to be confirmed. This page will show Payment confirmed once it is.</p>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-2xl">Progress</h2>
        <div className="bg-white p-5"><OrderTimeline status={o.status} pickup={pickup} /></div>
      </section>

      {o.shipments?.some((s: any) => s.tracking_number) && (
        <section className="mt-8">
          <h2 className="mb-3 text-2xl">Tracking</h2>
          <div className="space-y-1 bg-white p-5 text-sm">
            {o.shipments.filter((s: any) => s.tracking_number).map((s: any, i: number) => (
              <p key={i}>
                {s.carrier} {s.tracking_url ? <a className="underline" href={s.tracking_url}>{s.tracking_number}</a> : s.tracking_number}
              </p>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-2xl">Receipt</h2>
        <div className="bg-white p-5 text-sm">
          <ul className="divide-y divide-taupe/30">
            {o.order_items.map((i: any) => (
              <li key={i.id} className="flex justify-between gap-3 py-2">
                <span>{i.quantity} × {i.product_name}{i.variant_label ? ` (${i.variant_label})` : ""}</span>
                <span>{m(i.unit_price_minor * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-taupe/30 pt-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{m(o.subtotal_minor)}</dd></div>
            {o.discount_minor > 0 && <div className="flex justify-between"><dt>Discount{o.coupon_code ? ` (${o.coupon_code})` : ""}</dt><dd>−{m(o.discount_minor)}</dd></div>}
            <div className="flex justify-between"><dt>{pickup ? "Pickup fee" : "Shipping"}</dt><dd>{m(o.shipping_minor)}</dd></div>
            {o.tax_minor > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{m(o.tax_minor)}</dd></div>}
            <div className="flex justify-between text-base font-medium"><dt>Total ({MARKETS[market].currency})</dt><dd>{m(o.total_minor)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-taupe">Payment status: {paid ? "Paid" : o.payment_status}</p>
        </div>
      </section>

      {pickup ? (
        <section className="mt-8">
          <h2 className="mb-3 text-2xl">Pickup location</h2>
          <div className="bg-white p-5 text-sm">
            <p>Collecting as: {addr.full_name}</p>
            <p className="mt-1">{pickupAddressText}</p>
            <h3 className="mt-4 font-medium">How to collect your order</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">{PICKUP_STEPS.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-3 text-taupe">Order number: <strong>{o.order_number}</strong></p>
          </div>
        </section>
      ) : (
        <section className="mt-8">
          <h2 className="mb-3 text-2xl">Delivery address</h2>
          <div className="bg-white p-5 text-sm">
            {addr.full_name}<br />{addr.line1} {addr.line2}<br />{addr.city} {addr.region} {addr.postal_code}<br />{addr.country_code}
          </div>
        </section>
      )}

      {o.status === "awaiting_payment" && (
        <form action={cancelOrder} className="no-print mt-8">
          <input type="hidden" name="number" value={o.order_number} />
          <input type="hidden" name="token" value={sp.token ?? ""} />
          <button className="btn btn-outline">Cancel this order</button>
          <p className="mt-1 text-xs text-taupe">Only orders that have not been paid can be cancelled.</p>
        </form>
      )}

      <p className="no-print mt-8 text-xs text-taupe">Keep this page link private. Anyone with it can see your order.</p>
    </div>
  );
}
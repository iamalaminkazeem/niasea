import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/auth";
import { MARKETS, type MarketCode } from "@/lib/markets";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Order status", robots: { index: false } };
export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = {
  awaiting_payment: "Awaiting payment", paid: "Paid", processing: "Processing", supplier_processing: "Being prepared",
  shipped: "Shipped", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled",
  return_requested: "Return requested", refunded: "Refunded",
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ token?: string; pending?: string }> }) {
  const { number } = await params;
  const sp = await searchParams;
  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("*,order_items(*),shipments(carrier,tracking_number,tracking_url)")
    .eq("order_number", number).maybeSingle();
  if (!o) notFound();

  const user = await getUser();
  const tokenOk = sp.token && createHash("sha256").update(sp.token).digest("hex") === o.guest_access_token_hash;
  if (!(user && o.user_id === user.id) && !tokenOk) notFound();

  const market = o.market_code as MarketCode;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl">Order {o.order_number}</h1>
      <p className="mt-2 text-lg">Status: {LABEL[o.status] ?? o.status}</p>
      {o.payment_status === "paid" && <p className="mt-1 text-sm text-taupe">Payment confirmed. Thank you.</p>}
      {o.payment_status !== "paid" && (
        <p className="mt-1 text-sm text-taupe">
          {sp.pending ? "We are still waiting for your payment to be confirmed. This page will show Paid once it is." : "This order has not been paid, so it will not be processed."}
        </p>
      )}
      <ul className="mt-6 divide-y divide-taupe/30 bg-white p-4 text-sm">
        {o.order_items.map((i: any) => (
          <li key={i.id} className="flex justify-between py-2"><span>{i.quantity} × {i.product_name}{i.variant_label ? ` (${i.variant_label})` : ""}</span><span>{formatMoney(i.unit_price_minor * i.quantity, market)}</span></li>
        ))}
        <li className="flex justify-between py-2 font-medium"><span>Total ({MARKETS[market].currency})</span><span>{formatMoney(o.total_minor, market)}</span></li>
      </ul>
      {o.shipments?.map((s: any, i: number) => (
        <p key={i} className="mt-4 text-sm">Tracking: {s.carrier} {s.tracking_url ? <a className="underline" href={s.tracking_url}>{s.tracking_number}</a> : s.tracking_number}</p>
      ))}
      <p className="mt-6 text-xs text-taupe">Keep this page link private; it gives access to your order status.</p>
    </div>
  );
}

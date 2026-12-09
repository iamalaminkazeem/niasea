import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";
import { statusLabel } from "@/components/OrderTimeline";

export const metadata = { title: "My orders", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MyOrders() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account/orders");

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id,order_number,status,shipping_method,total_minor,market_code,created_at,order_items(product_name,quantity)")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl md:text-4xl">My orders</h1>
        <Link href="/account" className="text-sm underline">Back to account</Link>
      </div>

      {!orders?.length && (
        <p className="mt-8 text-sm text-taupe">
          You have no orders yet. <Link href="/shop" className="underline">Start shopping</Link>
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {orders?.map((o: any) => {
          const items = (o.order_items ?? []) as { product_name: string; quantity: number }[];
          const summary = items.slice(0, 2).map((i) => `${i.quantity} × ${i.product_name}`).join(", ") + (items.length > 2 ? ` and ${items.length - 2} more` : "");
          return (
            <li key={o.id} className="bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{o.order_number}</span>
                <span className="rounded-full border border-taupe px-3 py-0.5 text-xs">{statusLabel(o.status, o.shipping_method === "pickup")}</span>
              </div>
              <p className="mt-2 text-taupe">{summary}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span>{formatMoney(o.total_minor, o.market_code as MarketCode)} · {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                <Link href={`/order/${o.order_number}`} className="underline">View details and receipt</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
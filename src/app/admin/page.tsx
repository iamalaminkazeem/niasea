import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const admin = createAdminClient();
  const [{ data: paid }, { count: total }, { count: pending }, { data: recent }, { data: low }, { data: items }] = await Promise.all([
    admin.from("orders").select("market_code,currency_code,total_minor").in("payment_status", ["paid", "partially_refunded"]),
    admin.from("orders").select("id", { count: "exact", head: true }),
    admin.from("orders").select("id", { count: "exact", head: true }).eq("status", "awaiting_payment"),
    admin.from("orders").select("order_number,status,total_minor,market_code,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("product_variants").select("sku,stock_qty,low_stock_threshold,product:products(name)").eq("track_inventory", true).limit(200),
    admin.from("order_items").select("product_name,quantity,order:orders!inner(payment_status)").eq("order.payment_status", "paid"),
  ]);

  // Revenue is shown per currency. Currencies are never added together.
  const byMarket = new Map<string, number>();
  paid?.forEach((o) => byMarket.set(o.market_code, (byMarket.get(o.market_code) ?? 0) + o.total_minor));
  const lowStock = (low ?? []).filter((v: any) => v.stock_qty <= v.low_stock_threshold);
  const sales = new Map<string, number>();
  items?.forEach((i: any) => sales.set(i.product_name, (sales.get(i.product_name) ?? 0) + i.quantity));
  const best = [...sales.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Overview</h1>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Total orders" value={String(total ?? 0)} />
        <Stat label="Paid orders" value={String(paid?.length ?? 0)} />
        <Stat label="Awaiting payment" value={String(pending ?? 0)} />
        {(["NG", "US", "GB"] as MarketCode[]).map((m) => <Stat key={m} label={`Verified sales · ${m}`} value={formatMoney(byMarket.get(m) ?? 0, m)} />)}
      </div>
      <section><h2 className="mb-2 text-2xl">Recent orders</h2>
        <ul className="divide-y divide-taupe/30 bg-white text-sm">
          {recent?.map((o) => <li key={o.order_number} className="flex justify-between p-3"><span>{o.order_number}</span><span>{o.status.replace(/_/g, " ")}</span><span>{formatMoney(o.total_minor, o.market_code as MarketCode)}</span></li>)}
          {!recent?.length && <li className="p-3 text-taupe">No orders yet.</li>}
        </ul></section>
      <div className="grid gap-8 md:grid-cols-2">
        <section><h2 className="mb-2 text-2xl">Best sellers</h2><ul className="bg-white text-sm">{best.map(([n, q]) => <li key={n} className="flex justify-between p-3"><span>{n}</span><span>{q}</span></li>)}{!best.length && <li className="p-3 text-taupe">No paid sales yet.</li>}</ul></section>
        <section><h2 className="mb-2 text-2xl">Low stock</h2><ul className="bg-white text-sm">{lowStock.map((v: any) => <li key={v.sku} className="flex justify-between p-3"><span>{v.product?.name} · {v.sku}</span><span>{v.stock_qty}</span></li>)}{!lowStock.length && <li className="p-3 text-taupe">Nothing low.</li>}</ul></section>
      </div>
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="bg-white p-4"><div className="text-xs text-taupe">{label}</div><div className="mt-1 font-serif text-3xl">{value}</div></div>;
}

import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import { MARKETS, type MarketCode } from "@/lib/markets";

export const dynamic = "force-dynamic";

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const days = [7, 30, 90, 365].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const admin = createAdminClient();

  const [{ data: orders }, { data: allOrders }] = await Promise.all([
    admin.from("orders").select("id,email,shipping_method,market_code,total_minor,created_at,order_items(product_name,quantity,unit_price_minor)").eq("payment_status", "paid").gte("created_at", since).limit(5000),
    admin.from("orders").select("status,payment_status").gte("created_at", since).limit(5000),
  ]);

  const markets = Object.keys(MARKETS) as MarketCode[];
  const perMarket = markets.map((m) => {
    const os = (orders ?? []).filter((o) => o.market_code === m);
    const rev = os.reduce((s, o) => s + o.total_minor, 0);
    return { m, count: os.length, rev, aov: os.length ? Math.round(rev / os.length) : 0 };
  });

  const top = new Map<string, { qty: number; byMarket: Record<string, number> }>();
  for (const o of orders ?? []) for (const i of (o as any).order_items ?? []) {
    const t = top.get(i.product_name) ?? { qty: 0, byMarket: {} };
    t.qty += i.quantity;
    t.byMarket[o.market_code] = (t.byMarket[o.market_code] ?? 0) + i.quantity * i.unit_price_minor;
    top.set(i.product_name, t);
  }
  const topList = [...top.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 10);

  // This week vs last week (paid orders, last 7 days against the 7 before), per market
  const now = Date.now();
  const weekAgo = new Date(now - 7 * 86400000).toISOString();
  const twoWeeksAgo = new Date(now - 14 * 86400000).toISOString();
  const { data: recent } = await admin.from("orders").select("market_code,total_minor,created_at").eq("payment_status", "paid").gte("created_at", twoWeeksAgo).limit(5000);
  const weekly = markets.map((m) => {
    const mine = (recent ?? []).filter((o) => o.market_code === m);
    const thisW = mine.filter((o) => o.created_at >= weekAgo);
    const lastW = mine.filter((o) => o.created_at < weekAgo);
    const sum = (a: typeof mine) => a.reduce((t, o) => t + o.total_minor, 0);
    return { m, thisCount: thisW.length, lastCount: lastW.length, thisRev: sum(thisW), lastRev: sum(lastW) };
  }).filter((w) => w.thisCount || w.lastCount);
  const change = (a: number, b: number) => (b === 0 ? (a > 0 ? "new" : "–") : `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%`);

  // Repeat customers and pickup vs delivery (within the chosen period)
  const byEmail = new Map<string, number>();
  for (const o of (orders ?? []) as any[]) if (o.email) byEmail.set(o.email.toLowerCase(), (byEmail.get(o.email.toLowerCase()) ?? 0) + 1);
  const customers = byEmail.size;
  const repeat = [...byEmail.values()].filter((n) => n > 1).length;
  const pickupCount = ((orders ?? []) as any[]).filter((o) => o.shipping_method === "pickup").length;
  const deliveryCount = (orders?.length ?? 0) - pickupCount;

  const statusCount: Record<string, number> = {};
  for (const o of allOrders ?? []) statusCount[o.status] = (statusCount[o.status] ?? 0) + 1;
  const placed = allOrders?.length ?? 0;
  const paid = (allOrders ?? []).filter((o) => o.payment_status === "paid").length;

  // revenue per day (counts), simple bars
  const perDay = new Map<string, number>();
  for (const o of orders ?? []) { const d = o.created_at.slice(0, 10); perDay.set(d, (perDay.get(d) ?? 0) + 1); }
  const dayList = [...perDay.entries()].sort().slice(-30);
  const maxDay = Math.max(1, ...dayList.map(([, n]) => n));

  return (
    <div>
      <h1 className="mb-2 text-4xl">Analytics</h1>
      <p className="mb-4 text-sm text-taupe">Paid orders only. Each market is shown in its own currency; amounts are never added across currencies.</p>
      <div className="mb-6 flex gap-2 text-sm">
        {[7, 30, 90, 365].map((d) => <a key={d} href={`/admin/analytics?days=${d}`} className={`border px-3 py-1.5 ${days === d ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`}>{d === 365 ? "1 year" : `${d} days`}</a>)}
      </div>

      <div className="mb-3 bg-white p-4 text-sm">
        <div className="mb-2 text-taupe">This week compared with last week (paid orders)</div>
        {weekly.length === 0 && <div className="text-taupe">No paid orders in the last 14 days.</div>}
        {weekly.map((w) => (
          <div key={w.m} className="flex flex-wrap justify-between gap-2 py-1">
            <span>{MARKETS[w.m].name}</span>
            <span>{w.thisCount} orders ({change(w.thisCount, w.lastCount)}) · {formatMoney(w.thisRev, w.m)} ({change(w.thisRev, w.lastRev)})</span>
          </div>
        ))}
      </div>

      <div className="mb-3 grid gap-3 md:grid-cols-2">
        <div className="bg-white p-4 text-sm">
          <div className="mb-2 text-taupe">Customers in this period</div>
          <div>{customers} customer{customers === 1 ? "" : "s"}, {repeat} came back and bought again{customers ? ` (${Math.round((repeat / customers) * 100)}%)` : ""}</div>
        </div>
        <div className="bg-white p-4 text-sm">
          <div className="mb-2 text-taupe">Pickup or delivery</div>
          <div>Pickup: {pickupCount} · Delivery: {deliveryCount}</div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {perMarket.map((p) => (
          <div key={p.m} className="bg-white p-4">
            <div className="text-sm text-taupe">{MARKETS[p.m].name}</div>
            <div className="mt-1 text-2xl">{formatMoney(p.rev, p.m)}</div>
            <div className="mt-1 text-sm">{p.count} paid order{p.count === 1 ? "" : "s"} · average {formatMoney(p.aov, p.m)}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="bg-white p-4 text-sm">
          <div className="mb-2 text-taupe">Checkout funnel</div>
          <div>Orders started: {placed}</div>
          <div>Orders paid: {paid}{placed ? ` (${Math.round((paid / placed) * 100)}%)` : ""}</div>
          <div className="mt-3 text-taupe">By status</div>
          {Object.entries(statusCount).map(([s, n]) => <div key={s} className="flex justify-between"><span>{s.replace(/_/g, " ")}</span><span>{n}</span></div>)}
          {!placed && <div className="text-taupe">No orders in this period.</div>}
        </div>
        <div className="bg-white p-4 text-sm">
          <div className="mb-2 text-taupe">Best sellers</div>
          {topList.map(([name, t]) => <div key={name} className="flex justify-between gap-3"><span>{name}</span><span>{t.qty} sold</span></div>)}
          {!topList.length && <div className="text-taupe">No sales in this period.</div>}
        </div>
      </div>

      <div className="mt-3 bg-white p-4 text-sm">
        <div className="mb-3 text-taupe">Paid orders per day</div>
        <div className="flex h-32 items-end gap-1" role="img" aria-label="Paid orders per day">
          {dayList.map(([d, n]) => <div key={d} title={`${d}: ${n}`} className="flex-1 bg-charcoal" style={{ height: `${(n / maxDay) * 100}%` }} />)}
        </div>
        {!dayList.length && <div className="text-taupe">No paid orders in this period.</div>}
      </div>
    </div>
  );
}
import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";

export const dynamic = "force-dynamic";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const admin = createAdminClient();
  const [{ data: orders }, { data: profiles }] = await Promise.all([
    admin.from("orders").select("email,user_id,market_code,total_minor,payment_status,created_at").order("created_at", { ascending: false }).limit(5000),
    admin.from("profiles").select("id,full_name,phone,role,created_at").limit(5000),
  ]);

  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  type C = { email: string; name: string | null; phone: string | null; registered: boolean; orders: number; last: string; spend: Record<string, number> };
  const map = new Map<string, C>();
  for (const o of orders ?? []) {
    const key = o.email.toLowerCase();
    const prof = o.user_id ? byId.get(o.user_id) : undefined;
    const c: C = map.get(key) ?? { email: o.email, name: prof?.full_name ?? null, phone: prof?.phone ?? null, registered: !!o.user_id, orders: 0, last: o.created_at, spend: {} };
    if (o.payment_status === "paid") {
      c.orders += 1;
      c.spend[o.market_code] = (c.spend[o.market_code] ?? 0) + o.total_minor;
    }
    map.set(key, c);
  }
  let list = [...map.values()];
  const q = (sp.q ?? "").toLowerCase().trim();
  if (q) list = list.filter((c) => `${c.email} ${c.name ?? ""}`.toLowerCase().includes(q));
  list.sort((a, b) => b.orders - a.orders || b.last.localeCompare(a.last));

  return (
    <div>
      <h1 className="mb-2 text-4xl">Customers</h1>
      <p className="mb-4 text-sm text-taupe">Everyone who has placed an order, with registered accounts and guests together. Counts and spend include paid orders only. {profiles?.length ?? 0} registered accounts.</p>
      <form className="mb-4"><input name="q" defaultValue={sp.q} placeholder="Search name or email" className="input md:w-80" aria-label="Search" /></form>
      <div className="overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-taupe"><tr><th className="p-3">Customer</th><th className="p-3">Type</th><th className="p-3">Paid orders</th><th className="p-3">Total spent</th><th className="p-3">Last order</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.email} className="border-t border-taupe/20">
                <td className="p-3"><div className="font-medium">{c.name ?? "—"}</div><div className="text-taupe">{c.email}{c.phone ? ` · ${c.phone}` : ""}</div></td>
                <td className="p-3">{c.registered ? "Account" : "Guest"}</td>
                <td className="p-3">{c.orders}</td>
                <td className="p-3">{Object.entries(c.spend).map(([m, v]) => <div key={m}>{formatMoney(v, m as MarketCode)}</div>)}{!Object.keys(c.spend).length && "—"}</td>
                <td className="p-3">{new Date(c.last).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-4 text-taupe">No customers yet.</p>}
      </div>
    </div>
  );
}
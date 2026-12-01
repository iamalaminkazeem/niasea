import { createAdminClient } from "@/lib/supabase/admin";
import { saveCoupon } from "../actions";

export const dynamic = "force-dynamic";

export default async function Promotions() {
  const { data } = await createAdminClient().from("coupons").select("*").order("code");
  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Promotions</h1>
      <form action={saveCoupon} className="grid gap-3 bg-white p-4 md:grid-cols-5">
        <input name="code" placeholder="CODE" required className="input" />
        <input name="percent_off" placeholder="% off" type="number" min={1} max={100} className="input" />
        <input name="amount_off" placeholder="or amount off" className="input" />
        <select name="market_code" className="input"><option value="">All markets</option><option value="NG">Nigeria</option><option value="US">US</option><option value="GB">UK</option></select>
        <button className="btn">Create</button>
        <p className="text-xs text-taupe md:col-span-5">Fixed-amount codes need a specific market so the currency is known.</p>
      </form>
      <ul className="bg-white text-sm">{data?.map((c) => <li key={c.id} className="flex justify-between border-t border-taupe/30 p-3 first:border-0"><span>{c.code}</span><span>{c.percent_off ? `${c.percent_off}%` : `${(c.amount_off_minor ?? 0) / 100} ${c.currency_code}`}</span><span>{c.market_code ?? "all"} · used {c.redemption_count}</span></li>)}</ul>
    </div>
  );
}

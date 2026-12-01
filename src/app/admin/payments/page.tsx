import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";

export const dynamic = "force-dynamic";
const CUR_TO_MARKET: Record<string, MarketCode> = { NGN: "NG", USD: "US", GBP: "GB" };

export default async function Payments() {
  const { data } = await createAdminClient()
    .from("payments").select("reference,provider,amount_minor,currency_code,status,created_at,verified_at,order:orders(order_number)")
    .order("created_at", { ascending: false }).limit(200);
  return (
    <div>
      <h1 className="mb-4 text-4xl">Payments</h1>
      <div className="overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-taupe"><tr><th className="p-3">Reference</th><th>Provider</th><th>Amount</th><th>Currency</th><th>Status</th><th>Date</th><th>Order</th></tr></thead>
          <tbody>
            {data?.map((p: any) => (
              <tr key={p.reference} className="border-t border-taupe/30">
                <td className="p-3">{p.reference}</td><td>{p.provider}</td>
                <td>{formatMoney(p.amount_minor, CUR_TO_MARKET[p.currency_code])}</td><td>{p.currency_code}</td>
                <td>{p.status}</td><td>{new Date(p.created_at).toLocaleString()}</td><td>{p.order?.order_number}</td>
              </tr>
            ))}
            {!data?.length && <tr><td className="p-6 text-taupe" colSpan={7}>No payments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

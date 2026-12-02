import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";
import { updateReturn } from "../opsActions";

export const dynamic = "force-dynamic";
const STATUSES = ["requested", "approved", "rejected", "received", "refunded"];

export default async function Returns({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const admin = createAdminClient();
  const { data } = await admin
    .from("returns")
    .select("*,orders(order_number,email,market_code,total_minor,payments(amount_minor,refunded_minor,status,provider,reference)),order_items(product_name,variant_label,quantity)")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div>
      <h1 className="mb-2 text-4xl">Returns &amp; refunds</h1>
      <p className="mb-4 text-sm text-taupe">
        Money is sent back from your payment provider&apos;s dashboard (for example Paystack). After you have refunded the customer there, set the return to <b>refunded</b> and enter the amount so it is recorded here.
      </p>
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.saved && <p className="mb-4 bg-white p-3 text-sm text-green-700">Saved.</p>}
      <div className="space-y-4">
        {(data ?? []).map((r: any) => {
          const o = r.orders;
          const pay = (o?.payments ?? []).find((p: any) => p.status === "paid" || p.status === "partially_refunded" || p.refunded_minor > 0) ?? o?.payments?.[0];
          const m = (o?.market_code ?? "NG") as MarketCode;
          return (
            <form key={r.id} action={updateReturn} className="grid gap-3 bg-white p-4 text-sm md:grid-cols-2">
              <input type="hidden" name="id" value={r.id} />
              <div>
                <div className="font-medium">{o?.order_number} · {o?.email}</div>
                <div className="text-taupe">{new Date(r.created_at).toLocaleString()}</div>
                {r.order_items && <div className="mt-1">Item: {r.order_items.quantity} × {r.order_items.product_name} {r.order_items.variant_label ?? ""}</div>}
                <div className="mt-2 text-taupe">Customer&apos;s reason</div>
                <p>{r.reason}</p>
                {pay && <div className="mt-2 text-taupe">Paid {formatMoney(pay.amount_minor, m)} via {pay.provider} · already refunded {formatMoney(pay.refunded_minor, m)}</div>}
              </div>
              <div className="space-y-2">
                <select name="status" defaultValue={r.status} className="input">{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                <input name="refund_amount" inputMode="decimal" placeholder="Refund amount paid back (only for “refunded”)" className="input" />
                <textarea name="admin_notes" defaultValue={r.admin_notes ?? ""} placeholder="Internal notes" rows={2} className="input" />
                <button className="btn">Save</button>
              </div>
            </form>
          );
        })}
        {!data?.length && <p className="text-taupe">No return requests yet.</p>}
      </div>
    </div>
  );
}
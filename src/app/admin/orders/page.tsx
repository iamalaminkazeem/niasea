import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";
import { updateOrder } from "../actions";
import { isPickupOrder } from "@/lib/pickup";

const PICKUP_LABEL: Record<string, string> = { shipped: "shipped (on its way to pickup point)", out_for_delivery: "out for delivery = READY FOR PICKUP (emails the customer)", delivered: "delivered = COLLECTED" };

export const dynamic = "force-dynamic";
const STATUSES = ["awaiting_payment", "paid", "processing", "supplier_processing", "shipped", "out_for_delivery", "delivered", "cancelled", "return_requested", "refunded"];

export default async function Orders({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const admin = createAdminClient();
  const [{ data: orders }, { data: suppliers }] = await Promise.all([
    admin.from("orders").select("*,order_items(*),shipments(*)").order("created_at", { ascending: false }).limit(100),
    admin.from("suppliers").select("id,name").order("name"),
  ]);
  return (
    <div>
      <h1 className="mb-4 text-4xl">Orders</h1>
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      <div className="space-y-4">
        {orders?.map((o: any) => (
          <details key={o.id} className="bg-white p-4 text-sm">
            <summary className="flex cursor-pointer flex-wrap justify-between gap-3">
              <span className="font-medium">{o.order_number}</span><span>{o.email}</span>
              {isPickupOrder(o) && <span className="font-medium">PICKUP</span>}<span>Payment: {o.payment_status}</span><span>{o.status.replace(/_/g, " ")}</span>
              <span>{formatMoney(o.total_minor, o.market_code as MarketCode)}</span>
            </summary>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div>
                <div className="text-taupe">{isPickupOrder(o) ? "Pickup order (customer collects in Lagos)" : "Delivery address"}</div>
                <div>{o.shipping_address.full_name}, {o.shipping_address.line1} {o.shipping_address.line2}, {o.shipping_address.city} {o.shipping_address.region} {o.shipping_address.postal_code}, {o.shipping_address.country_code}</div>
                <div className="mt-2 text-taupe">Items</div>
                <ul>{o.order_items.map((i: any) => <li key={i.id}>{i.quantity} × {i.product_name} {i.variant_label ? `(${i.variant_label})` : ""} · {i.sku}</li>)}</ul>
                {o.shipments?.map((s: any) => <div key={s.id} className="mt-2">Tracking: {s.carrier} {s.tracking_number}</div>)}
              </div>
              <form action={updateOrder} className="space-y-2">
                <input type="hidden" name="id" value={o.id} />
                <select name="status" defaultValue={o.status} className="input">{STATUSES.map((s) => <option key={s} value={s}>{isPickupOrder(o) && PICKUP_LABEL[s] ? PICKUP_LABEL[s] : s.replace(/_/g, " ")}</option>)}</select>
                <select name="supplier_id" defaultValue={o.assigned_supplier_id ?? ""} className="input"><option value="">No supplier assigned</option>{suppliers?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                <input name="carrier" placeholder="Carrier (to add tracking)" className="input" />
                <input name="tracking_number" placeholder="Tracking number" className="input" />
                <input name="tracking_url" placeholder="Tracking URL (optional)" className="input" />
                <button className="btn">Update order</button>
                {o.payment_status !== "paid" && <p className="text-xs text-taupe">Unpaid orders cannot be moved into fulfilment.</p>}
              </form>
            </div>
          </details>
        ))}
        {!orders?.length && <p className="text-taupe">No orders yet.</p>}
      </div>
    </div>
  );
}
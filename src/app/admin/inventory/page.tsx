import { createAdminClient } from "@/lib/supabase/admin";
import { updateStock } from "../opsActions";

export const dynamic = "force-dynamic";

export default async function Inventory({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; filter?: string; q?: string }> }) {
  const sp = await searchParams;
  const admin = createAdminClient();
  const { data } = await admin
    .from("product_variants")
    .select("id,sku,size,colour,style,material,stock_qty,low_stock_threshold,stock_status,is_active,products(name)")
    .order("stock_qty", { ascending: true })
    .limit(1000);

  const q = (sp.q ?? "").toLowerCase().trim();
  let rows = (data ?? []) as any[];
  if (q) rows = rows.filter((v) => `${v.sku} ${v.products?.name ?? ""}`.toLowerCase().includes(q));
  const low = rows.filter((v) => v.stock_qty > 0 && v.stock_qty <= v.low_stock_threshold);
  const out = rows.filter((v) => v.stock_qty === 0);
  if (sp.filter === "low") rows = low;
  if (sp.filter === "out") rows = out;

  const tab = (f: string | undefined, label: string) => (
    <a href={`/admin/inventory${f ? `?filter=${f}` : ""}`} className={`border px-3 py-1.5 ${sp.filter === f || (!sp.filter && !f) ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`}>{label}</a>
  );

  return (
    <div>
      <h1 className="mb-2 text-4xl">Inventory</h1>
      <p className="mb-4 text-sm text-taupe">Stock is deducted automatically when a payment is confirmed. Edit a number and press Save to correct it.</p>
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.saved && <p className="mb-4 bg-white p-3 text-sm text-green-700">Saved.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {tab(undefined, "All")}{tab("low", `Low stock (${low.length})`)}{tab("out", `Out of stock (${out.length})`)}
        <form className="ml-auto"><input name="q" defaultValue={sp.q} placeholder="Search product or SKU" className="input" aria-label="Search" /></form>
      </div>
      <div className="space-y-2">
        {rows.map((v) => (
          <form key={v.id} action={updateStock} className="flex flex-wrap items-center gap-3 bg-white p-3 text-sm">
            <input type="hidden" name="id" value={v.id} />
            <div className="min-w-48 flex-1">
              <div className="font-medium">{v.products?.name}</div>
              <div className="text-taupe">{v.sku} · {[v.size, v.colour, v.style, v.material].filter(Boolean).join(" / ") || "Default"}{!v.is_active && " · inactive"}</div>
            </div>
            <label className="text-xs text-taupe">Stock<input name="stock_qty" type="number" min={0} defaultValue={v.stock_qty} className="input w-24" /></label>
            <label className="text-xs text-taupe">Low alert at<input name="low_stock_threshold" type="number" min={0} defaultValue={v.low_stock_threshold} className="input w-24" /></label>
            <span className={v.stock_qty === 0 ? "text-red-700" : v.stock_qty <= v.low_stock_threshold ? "text-amber-700" : "text-green-700"}>
              {v.stock_qty === 0 ? "Out" : v.stock_qty <= v.low_stock_threshold ? "Low" : "OK"}
            </span>
            <button className="btn">Save</button>
          </form>
        ))}
        {!rows.length && <p className="text-taupe">Nothing to show.</p>}
      </div>
    </div>
  );
}
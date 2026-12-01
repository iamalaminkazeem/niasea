import { createAdminClient } from "@/lib/supabase/admin";
import { toMajor } from "@/lib/money";
import { saveProduct } from "../actions";

const MARKETS = [["NG", "Nigeria (₦ NGN)"], ["US", "United States ($ USD)"], ["GB", "United Kingdom (£ GBP)"]] as const;

export default async function ProductForm({ id, notice }: { id?: string; notice?: { error?: string; saved?: string } }) {
  const admin = createAdminClient();
  const [{ data: cats }, { data: suppliers }] = await Promise.all([
    admin.from("categories").select("id,name,parent_id").order("sort_order"),
    admin.from("suppliers").select("id,name").order("name"),
  ]);
  let p: any = null;
  if (id) {
    const { data } = await admin.from("products").select("*,product_images(*),product_variants(*),market_prices(*),market_availability(*)").eq("id", id).single();
    p = data;
  }
  const price = (m: string, f: "price_minor" | "compare_at_minor") => p?.market_prices?.find((x: any) => x.market_code === m && !x.variant_id)?.[f];
  const avail = (m: string) => p?.market_availability?.find((x: any) => x.market_code === m)?.is_available;
  const variantsText = (p?.product_variants ?? []).map((v: any) => [v.sku, v.size ?? "", v.colour ?? "", v.style ?? "", v.material ?? "", v.stock_qty].join(" | ")).join("\n");
  const images = [...(p?.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);

  return (
    <form action={saveProduct} className="space-y-8">
      {notice?.error && <p className="bg-white p-3 text-sm text-red-700">{notice.error}</p>}
      {notice?.saved && <p className="bg-white p-3 text-sm">Saved.</p>}
      {id && <input type="hidden" name="id" value={id} />}

      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 font-serif text-2xl">Basic information</legend>
        <F label="Product name" name="name" def={p?.name} req />
        <F label="Slug (auto if empty)" name="slug" def={p?.slug} />
        <F label="Product ID / SKU" name="sku" def={p?.sku} req />
        <F label="Brand" name="brand" def={p?.brand} />
        <div className="md:col-span-2"><label className="label">Short description</label><input name="short_description" defaultValue={p?.short_description ?? ""} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Full description</label><textarea name="description" rows={5} defaultValue={p?.description ?? ""} className="input" /></div>
        <div><label className="label">Category / subcategory</label>
          <select name="category_id" defaultValue={p?.category_id ?? ""} className="input"><option value="">—</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? "— " : ""}{c.name}</option>)}</select></div>
        <div><label className="label">Gender</label>
          <select name="gender" defaultValue={p?.gender ?? ""} className="input"><option value="">—</option>{["women", "men", "unisex", "girls", "boys", "baby"].map((g) => <option key={g}>{g}</option>)}</select></div>
        <div><label className="label">Age group</label>
          <select name="age_group" defaultValue={p?.age_group ?? ""} className="input"><option value="">—</option>{["adult", "teen", "child", "baby"].map((g) => <option key={g}>{g}</option>)}</select></div>
        <F label="Tags (comma separated)" name="tags" def={(p?.tags ?? []).join(", ")} />
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-serif text-2xl">Prices and availability (entered per market, no auto conversion)</legend>
        <div className="space-y-3">
          {MARKETS.map(([m, label]) => (
            <div key={m} className="grid items-end gap-3 bg-white p-3 md:grid-cols-4">
              <div className="text-sm">{label}</div>
              <div><label className="label">Selling price</label><input name={`price_${m}`} defaultValue={toMajor(price(m, "price_minor"))} inputMode="decimal" className="input" /></div>
              <div><label className="label">Compare-at (optional)</label><input name={`compare_${m}`} defaultValue={toMajor(price(m, "compare_at_minor"))} inputMode="decimal" className="input" /></div>
              <label className="text-sm"><input type="checkbox" name={`avail_${m}`} defaultChecked={!!avail(m)} /> Sell in this market</label>
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-serif text-2xl">Variants and stock</legend>
        <p className="mb-1 text-xs text-taupe">One per line: SKU | size | colour | style | material | stock quantity. Example: ABC-001-M-BLK | M | Black | | Cotton | 12</p>
        <textarea name="variants" rows={5} defaultValue={variantsText} className="input font-mono text-sm" />
        <div className="mt-3 w-48"><label className="label">Low-stock threshold</label><input name="low_stock_threshold" type="number" min={0} defaultValue={p?.product_variants?.[0]?.low_stock_threshold ?? 3} className="input" /></div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-serif text-2xl">Images (JPEG, PNG, WebP, max 8MB each)</legend>
        <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple className="input" />
        <div className="mt-2"><label className="label">Alt text for new images</label><input name="alt_text" className="input" /></div>
        <div className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-6">
          {images.map((i: any) => (
            <div key={i.id} className="bg-white p-2 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${i.display_url}?tr=w-200`} alt={i.alt_text ?? ""} className="aspect-[3/4] w-full object-cover" />
              <label className="mt-1 block"><input type="radio" name="featured_image" value={i.id} defaultChecked={i.is_featured} /> Featured</label>
              <label className="block"><input type="checkbox" name="remove_image" value={i.id} /> Remove</label>
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 font-serif text-2xl">Shipping and supplier</legend>
        <F label="Weight (grams)" name="weight_grams" def={p?.weight_grams} />
        <F label="Shipping origin" name="shipping_origin" def={p?.shipping_origin} />
        <F label="Processing time (days)" name="processing_days" def={p?.processing_days} />
        <div className="md:col-span-2"><F label="Shipping restrictions" name="shipping_restrictions" def={p?.shipping_restrictions} /></div>
        <div><label className="label">Preferred supplier</label>
          <select name="preferred_supplier_id" defaultValue={p?.preferred_supplier_id ?? ""} className="input"><option value="">—</option>{suppliers?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
      </fieldset>

      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 font-serif text-2xl">Publication</legend>
        <div><label className="label">Status</label>
          <select name="status" defaultValue={p?.status ?? "draft"} className="input"><option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="scheduled">Scheduled</option><option value="archived">Archived</option></select></div>
        <div><label className="label">Schedule date (if scheduled)</label><input type="datetime-local" name="scheduled_publish_at" className="input" /></div>
        <label className="self-end text-sm"><input type="checkbox" name="featured" defaultChecked={p?.featured} /> Featured product</label>
      </fieldset>

      <button className="btn">Save product</button>
    </form>
  );
}

function F({ label, name, def, req }: { label: string; name: string; def?: any; req?: boolean }) {
  return <div><label className="label">{label}</label><input name={name} defaultValue={def ?? ""} required={req} className="input" /></div>;
}
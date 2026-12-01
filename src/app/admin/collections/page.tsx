import { createAdminClient } from "@/lib/supabase/admin";
import { addToCollection, saveCollection } from "../actions";

export const dynamic = "force-dynamic";

export default async function Collections() {
  const { data } = await createAdminClient().from("collections").select("*,collection_products(product_id)").order("created_at", { ascending: false });
  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Collections</h1>
      <form action={saveCollection} className="grid gap-3 bg-white p-4 md:grid-cols-2">
        <input name="title" placeholder="Title" required className="input" />
        <input name="slug" placeholder="Slug (optional)" className="input" />
        <input name="description" placeholder="Description" className="input md:col-span-2" />
        <div className="md:col-span-2"><label className="label">Banner image</label><input type="file" name="banner" accept="image/jpeg,image/png,image/webp" className="input" /></div>
        <label className="text-sm"><input type="checkbox" name="is_published" /> Published</label>
        <label className="text-sm"><input type="checkbox" name="is_featured" /> Featured on homepage</label>
        <button className="btn md:col-span-2">Create collection</button>
      </form>
      <ul className="space-y-3">
        {data?.map((c: any) => (
          <li key={c.id} className="bg-white p-4 text-sm">
            <div className="font-medium">{c.title} <span className="text-taupe">· {c.collection_products.length} products · {c.is_published ? "published" : "hidden"}</span></div>
            <form action={addToCollection} className="mt-2 flex gap-2">
              <input type="hidden" name="collection_id" value={c.id} />
              <input name="sku" placeholder="Add product by SKU" className="input w-64" />
              <button className="btn btn-outline">Add</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
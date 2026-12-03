import { createAdminClient } from "@/lib/supabase/admin";
import { ikUrl } from "@/lib/ikurl";
import { saveCategory } from "../actions";
import { updateCategory } from "../categoryActions";

export const dynamic = "force-dynamic";

export default async function Categories({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { data } = await createAdminClient().from("categories").select("*").order("sort_order").order("name");
  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Categories</h1>
      {sp.error && <p className="bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.saved && <p className="bg-white p-3 text-sm text-green-700">Saved.</p>}

      <form action={saveCategory} className="grid gap-3 bg-white p-4 md:grid-cols-4">
        <input name="name" placeholder="Name" required className="input" />
        <input name="slug" placeholder="Slug (optional)" className="input" />
        <select name="parent_id" className="input"><option value="">Top-level category</option>{data?.filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>Subcategory of {c.name}</option>)}</select>
        <button className="btn">Add</button>
        <input name="description" placeholder="Description (optional)" className="input md:col-span-4" />
      </form>

      <div>
        <p className="mb-3 text-sm text-taupe">The photo of a category is used on its homepage tile. Use a tall photo (portrait, about 3:4) so it is not cropped badly. JPEG, PNG or WebP, up to 8MB.</p>
        <div className="space-y-3">
          {data?.map((c) => (
            <form key={c.id} action={updateCategory} className="grid gap-3 bg-white p-4 text-sm md:grid-cols-[120px_1fr]">
              <input type="hidden" name="id" value={c.id} />
              <div>
                {c.image_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={ikUrl(c.image_url, 320)} alt={c.name} className="aspect-[3/4] w-full object-cover" />
                  : <div className="flex aspect-[3/4] w-full items-center justify-center bg-ivory text-xs text-taupe">No photo</div>}
              </div>
              <div className="space-y-2">
                <div className="text-taupe">{c.parent_id ? "Subcategory · " : ""}/{c.slug}</div>
                <div className="grid gap-2 md:grid-cols-[1fr_100px]">
                  <input name="name" defaultValue={c.name} required className="input" aria-label="Name" />
                  <input name="sort_order" type="number" defaultValue={c.sort_order} className="input" aria-label="Order" title="Order (lower shows first)" />
                </div>
                <input name="description" defaultValue={c.description ?? ""} placeholder="Description (optional)" className="input" />
                <div>
                  <label className="label" htmlFor={`img-${c.id}`}>{c.image_url ? "Replace photo" : "Add photo"}</label>
                  <input id={`img-${c.id}`} name="image" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={c.is_active} /> Visible on the site</label>
                  {c.image_url && <label className="flex items-center gap-2"><input type="checkbox" name="remove_image" /> Remove photo</label>}
                </div>
                <button className="btn">Save</button>
              </div>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
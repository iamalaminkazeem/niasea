import { createAdminClient } from "@/lib/supabase/admin";
import { saveCategory } from "../actions";

export const dynamic = "force-dynamic";

export default async function Categories() {
  const { data } = await createAdminClient().from("categories").select("*").order("sort_order");
  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Categories</h1>
      <form action={saveCategory} className="grid gap-3 bg-white p-4 md:grid-cols-4">
        <input name="name" placeholder="Name" required className="input" />
        <input name="slug" placeholder="Slug (optional)" className="input" />
        <select name="parent_id" className="input"><option value="">Top-level category</option>{data?.filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>Subcategory of {c.name}</option>)}</select>
        <button className="btn">Add</button>
        <input name="description" placeholder="Description (optional)" className="input md:col-span-4" />
      </form>
      <ul className="bg-white text-sm">{data?.map((c) => <li key={c.id} className="border-t border-taupe/30 p-3 first:border-0">{c.parent_id ? "— " : ""}{c.name} <span className="text-taupe">/{c.slug}</span></li>)}</ul>
    </div>
  );
}

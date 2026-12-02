import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { duplicateProduct, setProductStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const sp = await searchParams;
  const admin = createAdminClient();
  let q = admin.from("products").select("id,name,sku,slug,status,category:categories!products_category_id_fkey(name)").order("created_at", { ascending: false }).limit(200);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.q) q = q.or(`name.ilike.%${sp.q.replace(/[%,()]/g, " ")}%,sku.ilike.%${sp.q.replace(/[%,()]/g, " ")}%`);
  const { data } = await q;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Products</h1>
        <Link href="/admin/products/new" className="btn">Add New Product</Link>
      </div>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" className="input w-64" />
        <select name="status" defaultValue={sp.status ?? ""} className="input w-40"><option value="">All</option><option>draft</option><option>published</option><option>archived</option></select>
        <button className="btn">Filter</button>
      </form>
      <div className="overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-taupe"><tr><th className="p-3">Name</th><th>SKU</th><th>Category</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {data?.map((p: any) => (
              <tr key={p.id} className="border-t border-taupe/30">
                <td className="p-3"><Link href={`/admin/products/${p.id}`} className="underline">{p.name}</Link></td>
                <td>{p.sku}</td><td>{p.category?.name ?? "—"}</td><td>{p.status}</td>
                <td className="flex flex-wrap gap-2 p-3">
                  {p.status !== "published" && <form action={setProductStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="published" /><button className="underline">Publish</button></form>}
                  {p.status === "published" && <form action={setProductStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="draft" /><button className="underline">Unpublish</button></form>}
                  {p.status !== "archived" && <form action={setProductStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="archived" /><button className="underline">Archive</button></form>}
                  <form action={duplicateProduct}><input type="hidden" name="id" value={p.id} /><button className="underline">Duplicate</button></form>
                </td>
              </tr>
            ))}
            {!data?.length && <tr><td className="p-6 text-taupe" colSpan={5}>No products yet. Click Add New Product to start.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
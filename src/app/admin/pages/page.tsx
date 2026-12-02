import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAGE_DEFAULTS } from "@/lib/pageDefaults";

export const dynamic = "force-dynamic";

export default async function AdminPages({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { data } = await createAdminClient().from("pages").select("slug,title,body,is_published,updated_at");
  const rows = new Map((data ?? []).map((r) => [r.slug, r]));

  return (
    <div>
      <h1 className="mb-2 text-4xl">Pages</h1>
      <p className="mb-6 text-sm text-taupe">
        Edit your information pages here. A page goes live only when you tick Published, and it cannot be published while a
        [[PLACEHOLDER]] remains.
      </p>
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      <div className="overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-taupe"><tr><th className="p-3">Page</th><th>Address</th><th>Status</th><th>Placeholders left</th><th></th></tr></thead>
          <tbody>
            {PAGE_DEFAULTS.map((d) => {
              const r = rows.get(d.slug);
              const body = r?.body ?? d.body;
              const left = (body.match(/\[\[[^\]]*\]\]/g) ?? []).length;
              return (
                <tr key={d.slug} className="border-t border-taupe/30">
                  <td className="p-3">{r?.title ?? d.title}</td>
                  <td>/{d.slug}</td>
                  <td>{r?.is_published ? "Published" : r ? "Draft" : "Not started"}</td>
                  <td>{left}</td>
                  <td className="p-3"><Link href={`/admin/pages/${d.slug}`} className="underline">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
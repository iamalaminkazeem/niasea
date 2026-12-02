import { notFound } from "next/navigation";
import RichText from "@/components/RichText";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAGE_DEFAULTS } from "@/lib/pageDefaults";
import { savePage } from "../../pageActions";

export const dynamic = "force-dynamic";

export default async function EditPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const def = PAGE_DEFAULTS.find((p) => p.slug === slug);
  if (!def) notFound();

  const { data: row } = await createAdminClient().from("pages").select("title,body,is_published").eq("slug", slug).maybeSingle();
  const title = row?.title ?? def.title;
  const body = row?.body ?? def.body;
  const left = (body.match(/\[\[[^\]]*\]\]/g) ?? []).length;

  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Edit: {def.title}</h1>
      {sp.error && <p className="bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.saved && <p className="bg-white p-3 text-sm">Saved.</p>}
      {left > 0 && <p className="bg-white p-3 text-sm">{left} placeholder{left === 1 ? "" : "s"} still to fill in (highlighted in the preview below).</p>}

      <form action={savePage} className="space-y-4">
        <input type="hidden" name="slug" value={slug} />
        <div><label className="label" htmlFor="title">Page title</label><input id="title" name="title" defaultValue={title} required className="input" /></div>
        <div>
          <label className="label" htmlFor="body">Text</label>
          <textarea id="body" name="body" defaultValue={body} rows={26} required className="input font-mono text-sm" />
          <p className="mt-1 text-xs text-taupe">Format: ## Heading, ### Sub-heading, - list item, **bold**, [link text](/page). Leave a blank line between paragraphs.</p>
        </div>
        <label className="block text-sm"><input type="checkbox" name="is_published" defaultChecked={!!row?.is_published} /> Published (visible to customers at /{slug})</label>
        <button className="btn">Save page</button>
      </form>

      <section>
        <h2 className="mb-3 text-2xl">Preview of saved text</h2>
        <div className="bg-white p-6"><RichText text={body} /></div>
      </section>
    </div>
  );
}
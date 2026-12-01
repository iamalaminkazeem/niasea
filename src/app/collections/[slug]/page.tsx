import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMarket } from "@/lib/markets";
import { listProducts } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import ProtectedImage from "@/components/ProtectedImage";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("collections").select("id,title,slug,description,banner_url").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: c.title, description: c.description ?? undefined, alternates: { canonical: `/collections/${c.slug}` } } : {};
}

export default async function Collection({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await load(slug);
  if (!c) notFound();
  const market = await getMarket();
  const { products, total } = await listProducts({ market, collectionId: c.id });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {c.banner_url && <ProtectedImage src={c.banner_url} alt={c.title} sizes="100vw" priority className="mb-8 aspect-[16/6]" />}
      <h1 className="text-4xl">{c.title}</h1>
      {c.description && <p className="mt-2 text-taupe">{c.description}</p>}
      <p className="mt-1 text-sm text-taupe">{total} product{total === 1 ? "" : "s"}</p>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} p={p} market={market} />)}
      </div>
    </div>
  );
}

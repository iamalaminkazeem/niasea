import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://niasea.com";
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const [{ data: products }, { data: collections }] = await Promise.all([
    supabase.from("products").select("slug,updated_at").eq("status", "published"),
    supabase.from("collections").select("slug").eq("is_published", true),
  ]);
  const { data: pages } = await supabase.from("pages").select("slug").eq("is_published", true);
  return [
    { url: SITE, changeFrequency: "daily", priority: 1 },
    ...(pages ?? []).filter((p) => p.slug !== "contact").map((p) => ({ url: `${SITE}/${p.slug}`, priority: 0.4 })),
    { url: `${SITE}/contact`, priority: 0.4 },
    { url: `${SITE}/shop`, changeFrequency: "daily", priority: 0.8 },
    ...(collections ?? []).map((c) => ({ url: `${SITE}/collections/${c.slug}`, priority: 0.6 })),
    ...(products ?? []).map((p) => ({ url: `${SITE}/product/${p.slug}`, lastModified: p.updated_at, priority: 0.7 })),
  ];
}
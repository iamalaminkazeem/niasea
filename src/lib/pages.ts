import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type PageRow = { slug: string; title: string; body: string; is_published: boolean; updated_at: string };

export async function getPageRow(slug: string): Promise<PageRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select("slug,title,body,is_published,updated_at").eq("slug", slug).maybeSingle();
  return (data as PageRow | null) ?? null;
}

/** Published pages only. Cached per request, so the footer and layout share one query. */
export const getPublishedPages = cache(async (): Promise<{ slug: string; title: string }[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select("slug,title").eq("is_published", true);
  return data ?? [];
});
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAGE_DEFAULTS } from "@/lib/pageDefaults";

export async function savePage(formData: FormData) {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  if (!PAGE_DEFAULTS.some((p) => p.slug === slug)) redirect("/admin/pages?error=Unknown+page");

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body) redirect(`/admin/pages/${slug}?error=Title+and+text+are+required`);

  const publish = formData.get("is_published") === "on";
  if (publish && /\[\[[^\]]*\]\]/.test(body)) {
    redirect(`/admin/pages/${slug}?error=${encodeURIComponent("Replace every [[...]] placeholder with your real information before publishing.")}`);
  }

  await createAdminClient().from("pages").upsert({ slug, title, body, is_published: publish, updated_at: new Date().toISOString() });
  revalidatePath("/", "layout");
  redirect(`/admin/pages/${slug}?saved=1`);
}

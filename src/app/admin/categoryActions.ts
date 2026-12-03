"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadToImageKit } from "@/lib/imagekit";

export async function updateCategory(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!id || !name) redirect("/admin/categories?error=Name+is+required");

  const row: Record<string, any> = {
    name,
    description: String(formData.get("description") ?? "").trim() || null,
    sort_order: Math.floor(Number(formData.get("sort_order"))) || 0,
    is_active: formData.get("is_active") === "on",
  };

  const file = formData.get("image");
  let uploadError: string | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      row.image_url = (await uploadToImageKit(file, "/categories")).url;
    } catch (e: any) {
      uploadError = e?.message ?? "Image upload failed";
    }
  } else if (formData.get("remove_image") === "on") {
    row.image_url = null;
  }
  if (uploadError) redirect(`/admin/categories?error=${encodeURIComponent(uploadError)}`);

  const { error } = await createAdminClient().from("categories").update(row).eq("id", id);
  if (error) redirect(`/admin/categories?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect("/admin/categories?saved=1");
}
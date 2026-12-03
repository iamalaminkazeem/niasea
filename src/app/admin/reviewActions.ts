"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function moderateReview(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!id) redirect("/admin/reviews");
  if (decision === "delete") await admin.from("reviews").delete().eq("id", id);
  else if (decision === "approve" || decision === "reject") {
    await admin.from("reviews").update({ status: decision === "approve" ? "approved" : "rejected" }).eq("id", id);
  }
  revalidatePath("/admin/reviews");
  redirect("/admin/reviews");
}
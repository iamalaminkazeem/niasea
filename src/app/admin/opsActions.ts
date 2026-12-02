"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyRestocked } from "@/lib/stockAlerts";

/* ------------------------------ Inventory ------------------------------ */
export async function updateStock(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const id = String(formData.get("id") ?? "");
  const qty = Math.max(0, Math.floor(Number(formData.get("stock_qty"))));
  const threshold = Math.max(0, Math.floor(Number(formData.get("low_stock_threshold") ?? 3)));
  if (!id || !Number.isFinite(qty) || !Number.isFinite(threshold)) redirect("/admin/inventory?error=Enter+valid+numbers");

  const { data: v } = await admin.from("product_variants").select("product_id,stock_status,preorder_enabled").eq("id", id).single();
  if (!v) redirect("/admin/inventory?error=Variant+not+found");
  let status = v.stock_status as string;
  if (status !== "preorder") status = qty > 0 ? "in_stock" : "out_of_stock";

  const { error } = await admin.from("product_variants").update({ stock_qty: qty, low_stock_threshold: threshold, stock_status: status }).eq("id", id);
  if (error) redirect(`/admin/inventory?error=${encodeURIComponent(error.message)}`);
  if (qty > 0) await notifyRestocked(v.product_id);
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  redirect("/admin/inventory?saved=1");
}

/* ------------------------------ Returns ------------------------------ */
export async function updateReturn(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const notes = String(formData.get("admin_notes") ?? "").trim() || null;
  const refundMajor = String(formData.get("refund_amount") ?? "").trim();
  if (!["requested", "approved", "rejected", "received", "refunded"].includes(status)) redirect("/admin/returns?error=Bad+status");

  const { data: ret } = await admin.from("returns").select("id,order_id,status").eq("id", id).single();
  if (!ret) redirect("/admin/returns?error=Return+not+found");

  if (status === "refunded") {
    const amount = Math.round(Number(refundMajor.replace(/,/g, "")) * 100);
    if (!refundMajor || !Number.isFinite(amount) || amount <= 0) redirect("/admin/returns?error=Enter+the+refund+amount+you+paid+back");
    const { data: pay } = await admin.from("payments").select("id,amount_minor,refunded_minor").eq("order_id", ret.order_id).eq("status", "paid").maybeSingle();
    if (!pay) redirect("/admin/returns?error=No+paid+payment+found+for+this+order");
    const newTotal = pay.refunded_minor + amount;
    if (newTotal > pay.amount_minor) redirect("/admin/returns?error=Refund+is+more+than+the+amount+paid");
    // only add to the running total the first time a return is marked refunded
    if (ret.status !== "refunded") {
      const full = newTotal === pay.amount_minor;
      await admin.from("payments").update({ refunded_minor: newTotal }).eq("id", pay.id);
      await admin.from("orders").update(full ? { status: "refunded", payment_status: "refunded" } : { payment_status: "partially_refunded" }).eq("id", ret.order_id);
    }
  }
  if (status === "approved" || status === "received") {
    await admin.from("orders").update({ status: "return_requested" }).eq("id", ret.order_id).in("status", ["delivered", "shipped"]);
  }

  const { error } = await admin.from("returns").update({ status, admin_notes: notes }).eq("id", id);
  if (error) redirect(`/admin/returns?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin/returns");
  redirect("/admin/returns?saved=1");
}
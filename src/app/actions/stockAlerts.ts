"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMarket } from "@/lib/markets";
import { allow } from "@/lib/rateLimit";

export async function subscribeStockAlert(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "");
  const email = z.string().trim().email().safeParse(formData.get("email"));
  const back = `/product/${encodeURIComponent(slug)}`;
  if (!(await allow("stockalert-ip", 10, 3600))) redirect(`${back}?alert=invalid#stock-alert`);
  if (!email.success || !productId || !variantId) redirect(`${back}?alert=invalid#stock-alert`);

  const admin = createAdminClient();
  // make sure the variant really belongs to this product and is actually out of stock
  const { data: v } = await admin.from("product_variants").select("id,product_id,stock_qty,stock_status").eq("id", variantId).eq("product_id", productId).maybeSingle();
  if (!v) redirect(`${back}?alert=invalid#stock-alert`);

  const { error } = await admin.from("stock_alerts").upsert(
    { product_id: productId, variant_id: variantId, email: email.data.toLowerCase(), market_code: await getMarket(), notified_at: null },
    { onConflict: "variant_id,email", ignoreDuplicates: false },
  );
  redirect(`${back}?alert=${error ? "error" : "ok"}#stock-alert`);
}
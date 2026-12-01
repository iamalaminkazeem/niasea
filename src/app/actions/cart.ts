"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readCart, writeCart } from "@/lib/cart";
import { createAdminClient } from "@/lib/supabase/admin";

export async function addToCart(formData: FormData) {
  const variantId = String(formData.get("variantId") ?? "");
  const qty = Math.min(99, Math.max(1, parseInt(String(formData.get("quantity") ?? "1"), 10) || 1));
  if (!/^[0-9a-f-]{36}$/i.test(variantId)) return;

  const admin = createAdminClient();
  const { data: v } = await admin.from("product_variants").select("id,is_active").eq("id", variantId).maybeSingle();
  if (!v?.is_active) return;

  const cart = await readCart();
  const existing = cart.find((c) => c.v === variantId);
  if (existing) existing.q = Math.min(99, existing.q + qty);
  else cart.push({ v: variantId, q: qty });
  await writeCart(cart);
  revalidatePath("/", "layout");
  redirect("/cart");
}

export async function updateCartQty(formData: FormData) {
  const variantId = String(formData.get("variantId"));
  const qty = parseInt(String(formData.get("quantity")), 10);
  const cart = (await readCart()).filter((c) => c.v !== variantId || qty > 0);
  const item = cart.find((c) => c.v === variantId);
  if (item) item.q = Math.min(99, qty);
  await writeCart(cart);
  revalidatePath("/", "layout");
}

export async function removeFromCart(formData: FormData) {
  const variantId = String(formData.get("variantId"));
  await writeCart((await readCart()).filter((c) => c.v !== variantId));
  revalidatePath("/", "layout");
}

export async function applyCoupon(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  redirect(code ? `/cart?code=${encodeURIComponent(code)}` : "/cart");
}

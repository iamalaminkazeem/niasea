"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow } from "@/lib/rateLimit";
import { getUser } from "@/lib/auth";
import { getMarket } from "@/lib/markets";

export async function subscribeNewsletter(formData: FormData) {
  if (!(await allow("newsletter-ip", 5, 3600))) redirect("/?newsletter=invalid#newsletter");
  const email = z.string().email().safeParse(formData.get("email"));
  if (!email.success) redirect("/?newsletter=invalid#newsletter");
  // Admin client so someone who unsubscribed earlier can sign up again.
  await createAdminClient()
    .from("newsletter_subscribers")
    .upsert({ email: email.data.toLowerCase(), market_code: await getMarket(), unsubscribed_at: null });
  redirect("/?newsletter=ok#newsletter");
}

export async function toggleWishlist(formData: FormData) {
  const productId = String(formData.get("productId"));
  const slug = String(formData.get("slug"));
  const user = await getUser();
  if (!user) redirect(`/login?next=/product/${slug}`);
  const supabase = await createClient();
  const { data } = await supabase.from("wishlists").select("product_id").eq("user_id", user.id).eq("product_id", productId).maybeSingle();
  if (data) await supabase.from("wishlists").delete().eq("user_id", user.id).eq("product_id", productId);
  else await supabase.from("wishlists").insert({ user_id: user.id, product_id: productId });
  revalidatePath(`/product/${slug}`);
  revalidatePath("/wishlist");
  if (String(formData.get("back")) === "/wishlist") redirect("/wishlist");
}

export async function requestReturn(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const orderId = String(formData.get("orderId"));
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return;
  await supabase.from("returns").insert({ order_id: orderId, user_id: user.id, reason });
  revalidatePath("/account");
}
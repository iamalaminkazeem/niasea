"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function submitReview(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const back = `/product/${encodeURIComponent(slug)}`;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);

  const rating = Math.floor(Number(formData.get("rating")));
  const title = String(formData.get("title") ?? "").trim().slice(0, 100) || null;
  const body = String(formData.get("body") ?? "").trim().slice(0, 2000);
  if (!productId || !(rating >= 1 && rating <= 5) || body.length < 10) redirect(`${back}?review=invalid#reviews`);

  const admin = createAdminClient();
  // only people with a paid order for this product may review it
  const { data: bought } = await admin
    .from("order_items")
    .select("id,orders!inner(user_id,payment_status)")
    .eq("product_id", productId)
    .eq("orders.user_id", user.id)
    .eq("orders.payment_status", "paid")
    .limit(1);
  if (!bought?.length) redirect(`${back}?review=notbuyer#reviews`);

  const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const first = (prof?.full_name ?? "").trim().split(/\s+/)[0];
  const { error } = await admin.from("reviews").upsert(
    { product_id: productId, user_id: user.id, author_name: first || "Customer", rating, title, body, status: "pending" },
    { onConflict: "product_id,user_id" },
  );
  redirect(`${back}?review=${error ? "error" : "ok"}#reviews`);
}
"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadToImageKit } from "@/lib/imagekit";
import { allow } from "@/lib/rateLimit";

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

  // optional photos (max 2). A bad photo never blocks the written review.
  if (!(await allow("review", 6, 3600, user.id))) redirect(`${back}?review=error#reviews`);
  const photo_urls: string[] = [];
  for (const f of formData.getAll("photos")) {
    if (photo_urls.length >= 2) break;
    if (f instanceof File && f.size > 0) {
      try { photo_urls.push((await uploadToImageKit(f, "/reviews")).url); } catch { /* skip invalid photo */ }
    }
  }

  const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const first = (prof?.full_name ?? "").trim().split(/\s+/)[0];
  const { error } = await admin.from("reviews").upsert(
    { product_id: productId, user_id: user.id, author_name: first || "Customer", rating, title, body, photo_urls, status: "pending" },
    { onConflict: "product_id,user_id" },
  );
  redirect(`${back}?review=${error ? "error" : "ok"}#reviews`);
}
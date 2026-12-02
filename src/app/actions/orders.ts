"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/auth";
import { orderAccessToken } from "@/lib/orderToken";

/** Guests find their order with the order number and the email used at checkout. */
export async function trackOrder(formData: FormData) {
  let number = String(formData.get("number") ?? "").trim().toUpperCase();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (/^\d+$/.test(number)) number = `NIA-${number}`; // allow typing just the digits
  if (!number || !email) redirect("/track?error=Please+enter+your+order+number+and+email");

  const admin = createAdminClient();
  const { data: o } = await admin.from("orders").select("id,order_number,email").eq("order_number", number).maybeSingle();
  if (!o || o.email.toLowerCase() !== email) {
    redirect("/track?error=We+could+not+find+an+order+with+those+details");
  }
  redirect(`/order/${o.order_number}?token=${orderAccessToken(o.id)}`);
}

/** Cancels an order that has not been paid. Paid orders cannot be cancelled here. */
export async function cancelOrder(formData: FormData) {
  const number = String(formData.get("number") ?? "");
  const token = String(formData.get("token") ?? "");
  const back = `/order/${number}${token ? `?token=${encodeURIComponent(token)}` : ""}`;

  const admin = createAdminClient();
  const { data: o } = await admin
    .from("orders")
    .select("id,user_id,status,payment_status,guest_access_token_hash")
    .eq("order_number", number)
    .maybeSingle();
  if (!o) redirect("/");

  const user = await getUser();
  const tokenOk = !!token && createHash("sha256").update(token).digest("hex") === o.guest_access_token_hash;
  if (!((user && o.user_id === user.id) || tokenOk)) redirect("/");

  if (o.status !== "awaiting_payment" || o.payment_status === "paid") redirect(back);

  await admin.from("orders").update({ status: "cancelled", payment_status: "cancelled" }).eq("id", o.id).eq("status", "awaiting_payment");
  await admin.from("payments").update({ status: "cancelled" }).eq("order_id", o.id).in("status", ["pending", "processing"]);
  redirect(back);
}
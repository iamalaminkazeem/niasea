"use server";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { orderAccessToken } from "@/lib/orderToken";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/auth";
import { getMarket, MARKETS } from "@/lib/markets";
import { loadCartLines, subtotalOf } from "@/lib/cart";
import { computeTotals, servedNgStates } from "@/lib/pricing";
import { nomba, paystack, siteUrl } from "@/lib/payments/providers";
import { allow } from "@/lib/rateLimit";
import { PICKUP, pickupAvailable } from "@/lib/pickup";
import { NG_STATES } from "@/lib/ngStates";

const Schema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(5).max(30),
  line1: z.string().max(200).optional(),
  line2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  region: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  code: z.string().max(40).optional(),
});

export async function startPayment(formData: FormData) {
  if (!(await allow("checkout-ip", 10, 600))) redirect("/checkout?error=Too+many+attempts.+Please+wait+a+few+minutes+and+try+again");
  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/checkout?error=Please+check+your+details");
  const f = parsed.data;

  const market = await getMarket();
  const pickup = formData.get("method") === "pickup" && pickupAvailable(market);
  if (!pickup && ((f.line1 ?? "").trim().length < 3 || (f.city ?? "").trim().length < 2)) redirect("/checkout?error=Please+enter+your+delivery+address+and+city");
  const state = !pickup && market === "NG" ? (f.region ?? "") : null;
  if (state !== null && !NG_STATES.includes(state)) redirect("/checkout?error=Please+choose+your+state+first");
  if (state) {
    const served = await servedNgStates();
    if (served && !served.includes(state)) redirect("/checkout?error=Sorry%2C+we+do+not+deliver+to+that+state+yet.+Please+choose+another+state+or+use+pickup");
  }
  const lines = await loadCartLines(market);
  if (!lines.length) redirect("/cart");
  if (lines.some((l) => l.problem)) redirect("/cart?error=Some+items+need+attention");

  // Prices come from the database, never from the browser.
  const subtotal = subtotalOf(lines);
  const totals = await computeTotals(market, subtotal, f.code, pickup ? "pickup" : "delivery", state);
  if (totals.shippingPending) redirect("/checkout?error=Please+choose+your+state+first");
  if (totals.couponError) redirect(`/checkout?error=${encodeURIComponent(totals.couponError)}`);
  if (totals.total <= 0) redirect("/cart");

  const admin = createAdminClient();
  const user = await getUser();
  const orderId = randomUUID();
  const token = orderAccessToken(orderId); // same link can be rebuilt for emails
  const currency = MARKETS[market].currency;

  const { data: order, error } = await admin
    .from("orders")
    .insert({
      id: orderId,
      user_id: user?.id ?? null,
      guest_email: user ? null : f.email,
      guest_access_token_hash: createHash("sha256").update(token).digest("hex"),
      email: f.email,
      phone: f.phone,
      market_code: market,
      currency_code: currency,
      subtotal_minor: totals.subtotal,
      discount_minor: totals.discount,
      shipping_minor: totals.shipping,
      tax_minor: totals.tax,
      total_minor: totals.total,
      coupon_code: totals.couponCode,
      shipping_method: pickup ? "pickup" : "delivery",
      shipping_address: pickup
        ? {
            full_name: f.fullName, pickup: true,
            line1: `PICKUP: ${PICKUP.houseNo} ${PICKUP.street}, nearest bus stop ${PICKUP.busStop}`, line2: "",
            city: PICKUP.lga, region: PICKUP.state, postal_code: "", country_code: market,
          }
        : {
            full_name: f.fullName, line1: f.line1, line2: f.line2 ?? "", city: f.city,
            region: f.region ?? "", postal_code: f.postalCode ?? "", country_code: market,
          },
      status: "awaiting_payment",
      payment_status: "pending",
    })
    .select("id,order_number")
    .single();
  if (error || !order) redirect("/checkout?error=Could+not+create+order");

  await admin.from("order_items").insert(
    lines.map((l) => ({
      order_id: order.id,
      product_id: l.productId,
      variant_id: l.variantId,
      product_name: l.productName,
      variant_label: l.variantLabel,
      sku: l.sku,
      image_url: l.imageUrl,
      quantity: l.quantity,
      unit_price_minor: l.unitPriceMinor!,
      supplier_id: l.supplierId,
    })),
  );

  const reference = `NIA-${order.order_number.replace("NIA-", "")}-${randomBytes(5).toString("hex")}`;
  const provider = market === "NG" ? "paystack" : "nomba";
  await admin.from("payments").insert({
    order_id: order.id, provider, reference, amount_minor: totals.total, currency_code: currency, status: "processing",
  });

  const base = siteUrl();
  const returnBase = `${base}/checkout/return?ref=${reference}&token=${token}`;
  try {
    const init =
      provider === "paystack"
        ? await paystack.init({ reference, email: f.email, amountMinor: totals.total, returnUrl: returnBase })
        : await nomba.init({ reference, email: f.email, amountMinor: totals.total, currency, returnUrl: returnBase });
    redirect(init.redirectUrl);
  } catch (e: any) {
    if (e?.digest?.startsWith?.("NEXT_REDIRECT")) throw e;
    await admin.from("payments").update({ status: "failed", failure_reason: String(e?.message ?? e) }).eq("reference", reference);
    redirect("/checkout?error=Payment+could+not+be+started.+Please+try+again");
  }
}
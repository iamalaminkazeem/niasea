import "server-only";
import { createAdminClient } from "../supabase/admin";
import { nomba, paystack, stripe, type VerifyResult } from "./providers";
import { sendOrderConfirmation } from "../orderEmails";

/**
 * The ONLY path that can mark an order as paid.
 * It re-verifies with the provider server-to-server, then calls the
 * mark_payment_paid() database function, which re-checks amount + currency
 * and is idempotent. A browser redirect alone never marks anything paid.
 */
export async function verifyAndFinalize(input: {
  reference: string;
  stripeSessionId?: string;
}): Promise<{ status: "paid" | "failed" | "pending"; orderNumber: string | null }> {
  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id,order_id,provider,status,order:orders(order_number)")
    .eq("reference", input.reference)
    .maybeSingle();
  if (!payment) return { status: "failed", orderNumber: null };
  const orderNumber = (payment.order as any)?.order_number ?? null;
  if (payment.status === "paid") return { status: "paid", orderNumber };

  let result: VerifyResult;
  if (payment.provider === "nomba") result = await nomba.verify(input.reference);
  else if (payment.provider === "paystack") result = await paystack.verify(input.reference);
  else if (payment.provider === "stripe") {
    if (!input.stripeSessionId) return { status: "pending", orderNumber };
    result = await stripe.verifySession(input.stripeSessionId);
    if (result.reference !== input.reference) return { status: "failed", orderNumber };
  } else return { status: "failed", orderNumber };

  if (result.paid) {
    const { error } = await admin.rpc("mark_payment_paid", {
      p_reference: input.reference,
      p_provider_txn: result.providerTxnId ?? "",
      p_amount_minor: result.amountMinor,
      p_currency: result.currency.toUpperCase(),
    });
    if (error) return { status: "failed", orderNumber };
    await sendOrderConfirmation(payment.order_id); // sends once; never blocks or breaks payment
    return { status: "paid", orderNumber };
  }
  if (result.failed) {
    await admin.from("payments").update({ status: "failed" }).eq("id", payment.id).neq("status", "paid");
    return { status: "failed", orderNumber };
  }
  return { status: "pending", orderNumber };
}
import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/payments/providers";
import { verifyAndFinalize } from "@/lib/payments/finalize";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!stripe.verifySignature(raw, req.headers.get("stripe-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw);
  const session = event?.data?.object;
  const reference: string | undefined = session?.client_reference_id;

  const admin = createAdminClient();
  const { error } = await admin.from("payment_events").insert({ provider: "stripe", event_id: event.id, reference, payload: event });
  if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });

  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && reference) {
    await verifyAndFinalize({ reference, stripeSessionId: session.id });
  }
  await admin.from("payment_events").update({ processed_at: new Date().toISOString() }).eq("provider", "stripe").eq("event_id", event.id);
  return NextResponse.json({ ok: true });
}

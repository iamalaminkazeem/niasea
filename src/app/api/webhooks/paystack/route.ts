import { NextResponse, type NextRequest } from "next/server";
import { paystack } from "@/lib/payments/providers";
import { verifyAndFinalize } from "@/lib/payments/finalize";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!paystack.verifySignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw);
  const reference: string | undefined = event?.data?.reference;
  const eventId = `${event?.event}:${event?.data?.id ?? reference}`;

  const admin = createAdminClient();
  const { error } = await admin.from("payment_events").insert({ provider: "paystack", event_id: eventId, reference, payload: event });
  if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true }); // already handled

  if (event?.event === "charge.success" && reference) {
    await verifyAndFinalize({ reference }); // re-verified with Paystack, never trusts the body
  }
  await admin.from("payment_events").update({ processed_at: new Date().toISOString() }).eq("provider", "paystack").eq("event_id", eventId);
  return NextResponse.json({ ok: true });
}

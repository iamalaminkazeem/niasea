import { NextResponse, type NextRequest } from "next/server";
import { nomba } from "@/lib/payments/providers";
import { verifyAndFinalize } from "@/lib/payments/finalize";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const raw = await req.text();
  let event: any;
  try { event = JSON.parse(raw); } catch { event = null; }
  // Nomba pings the URL when you save it. A ping (no event) just gets 200; it is never processed.
  if (!event?.event_type) return NextResponse.json({ ok: true });
  if (!nomba.verifySignature(event, req.headers)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const reference: string | undefined = event?.data?.order?.orderReference ?? undefined;
  const eventId = String(event?.requestId ?? `${event?.event_type}:${event?.data?.transaction?.transactionId}`);

  const admin = createAdminClient();
  const { error } = await admin.from("payment_events").insert({ provider: "nomba", event_id: eventId, reference, payload: event });
  if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });

  // Never trust the body: finalize re-verifies with Nomba. If the event carries no order
  // reference we just record it; the customer's return redirect still finalizes the order.
  if (event?.event_type === "payment_success" && reference) {
    await verifyAndFinalize({ reference });
  }
  await admin.from("payment_events").update({ processed_at: new Date().toISOString() }).eq("provider", "nomba").eq("event_id", eventId);
  return NextResponse.json({ ok: true });
}
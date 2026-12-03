import { NextResponse, type NextRequest } from "next/server";
import { sendAbandonedCartReminders } from "@/lib/abandonedCart";

export const dynamic = "force-dynamic";

// Vercel Cron calls this daily and sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await sendAbandonedCartReminders();
  return NextResponse.json(result);
}
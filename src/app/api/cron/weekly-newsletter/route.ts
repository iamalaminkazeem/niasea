import { NextResponse, type NextRequest } from "next/server";
import { sendWeeklyNewsletter } from "@/lib/newsletter";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Vercel Cron calls this every Wednesday and sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await sendWeeklyNewsletter());
}
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validUnsubscribeToken } from "@/lib/newsletter";

export const dynamic = "force-dynamic";

const page = (title: string, msg: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;background:#F4EFE7;font-family:Arial,Helvetica,sans-serif;color:#242321"><div style="max-width:480px;margin:80px auto;padding:0 20px;text-align:center"><div style="font-family:Georgia,serif;font-size:26px;letter-spacing:6px;margin-bottom:24px">NIASEA</div><h1 style="font-family:Georgia,serif;font-weight:500;font-size:24px">${title}</h1><p style="font-size:14px;line-height:1.6">${msg}</p><p><a href="/" style="color:#242321">Back to NIASEA</a></p></div></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

// Opened from the link at the bottom of every newsletter (and by mail apps' Unsubscribe button).
export async function GET(req: NextRequest) {
  const email = (req.nextUrl.searchParams.get("e") ?? "").trim().toLowerCase();
  const token = req.nextUrl.searchParams.get("t") ?? "";
  if (!email || !token || !validUnsubscribeToken(email, token)) {
    return page("Link not valid", "This unsubscribe link is not valid. Please contact support@niasea.com and we will remove you.", 400);
  }
  await createAdminClient().from("newsletter_subscribers").update({ unsubscribed_at: new Date().toISOString() }).eq("email", email);
  return page("You have been unsubscribed", "You will no longer receive our newsletter. You will still get emails about your orders.");
}
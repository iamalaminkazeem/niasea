import { NextResponse, type NextRequest } from "next/server";
import { verifyAndFinalize } from "@/lib/payments/finalize";
import { CART_COOKIE } from "@/lib/cart";

/**
 * Landing point after the provider redirects the customer back.
 * The redirect itself proves nothing: payment is verified server-to-server here.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const ref = url.searchParams.get("ref") ?? "";
  const token = url.searchParams.get("token") ?? "";
  const sessionId = url.searchParams.get("session_id") ?? undefined;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? url.origin;

  const result = await verifyAndFinalize({ reference: ref, stripeSessionId: sessionId });

  if (result.status === "failed" || !result.orderNumber) {
    return NextResponse.redirect(`${origin}/checkout?error=${encodeURIComponent("Payment was not completed. You have not been charged for an unconfirmed payment. Please try again.")}`);
  }
  const res = NextResponse.redirect(`${origin}/order/${result.orderNumber}?token=${token}${result.status === "pending" ? "&pending=1" : ""}`);
  if (result.status === "paid") res.cookies.delete(CART_COOKIE);
  return res;
}

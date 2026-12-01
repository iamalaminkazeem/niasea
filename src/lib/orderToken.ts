import "server-only";
import { createHmac } from "node:crypto";

/**
 * Private access token for viewing one order's status page (guests have no login).
 * Derived from the order id with a server secret, so emails can include the link
 * without the raw token being stored. The order page checks it against a stored hash.
 */
export function orderAccessToken(orderId: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHmac("sha256", secret).update(`order:${orderId}`).digest("hex").slice(0, 48);
}
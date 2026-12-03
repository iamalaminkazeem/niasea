import "server-only";
import { createAdminClient } from "./supabase/admin";
import { sendEmail } from "./email";
import { formatMoney } from "./money";
import type { MarketCode } from "./markets";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Sends one reminder for each checkout that was started but never paid.
 * Window: older than 1 hour, newer than 3 days. Never emails someone who has since paid.
 */
export async function sendAbandonedCartReminders(): Promise<{ checked: number; sent: number }> {
  const admin = createAdminClient();
  const now = Date.now();
  const { data: orders } = await admin
    .from("orders")
    .select("id,email,market_code,created_at,subtotal_minor,order_items(product_name,variant_label,quantity,unit_price_minor,products(slug))")
    .eq("status", "awaiting_payment")
    .neq("payment_status", "paid")
    .is("abandoned_reminder_sent_at", null)
    .lt("created_at", new Date(now - 60 * 60 * 1000).toISOString())
    .gt("created_at", new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: true })
    .limit(50);

  let sent = 0;
  for (const o of (orders ?? []) as any[]) {
    try {
      // skip if this customer has paid for something since
      const { count } = await admin
        .from("orders")
        .select("id", { count: "exact", head: true })
        .ilike("email", o.email)
        .eq("payment_status", "paid")
        .gte("created_at", o.created_at);
      if (count && count > 0) {
        await admin.from("orders").update({ abandoned_reminder_sent_at: new Date().toISOString() }).eq("id", o.id);
        continue;
      }

      // claim first so the same order is never emailed twice
      const { data: claimed } = await admin
        .from("orders")
        .update({ abandoned_reminder_sent_at: new Date().toISOString() })
        .eq("id", o.id)
        .is("abandoned_reminder_sent_at", null)
        .select("id");
      if (!claimed?.length) continue;

      const m = o.market_code as MarketCode;
      const items = (o.order_items ?? []) as any[];
      const cart = `${SITE()}/cart`;
      const rows = items
        .map((i) => {
          const link = i.products?.slug ? `${SITE()}/product/${encodeURIComponent(i.products.slug)}` : cart;
          return `<tr><td style="padding:6px 0"><a href="${esc(link)}" style="color:#242321">${esc(i.quantity)} × ${esc(i.product_name)}${i.variant_label ? ` (${esc(i.variant_label)})` : ""}</a></td><td style="padding:6px 0;text-align:right">${formatMoney(i.unit_price_minor * i.quantity, m)}</td></tr>`;
        })
        .join("");

      const html = `<!doctype html><html><body style="margin:0;background:#F4EFE7;font-family:Arial,Helvetica,sans-serif;color:#242321"><div style="max-width:560px;margin:0 auto;padding:32px 20px"><div style="font-family:Georgia,serif;font-size:26px;letter-spacing:6px;margin-bottom:24px">NIASEA</div><div style="background:#fff;padding:28px"><h1 style="font-family:Georgia,serif;font-weight:500;font-size:24px;margin:0 0 16px">You left something behind</h1><p style="font-size:14px;line-height:1.6;margin:0 0 16px">You started a checkout but did not finish paying, so nothing has been charged. These items are still waiting for you:</p><table style="width:100%;font-size:14px;border-collapse:collapse">${rows}</table><p style="margin:24px 0 0"><a href="${esc(cart)}" style="background:#242321;color:#fff;padding:12px 22px;text-decoration:none;font-size:14px">Return to your cart</a></p><p style="font-size:12px;color:#A69E91;margin-top:16px">Stock is limited and prices may change. This is a one-time reminder about the checkout you started. No payment is taken until you complete it online.</p></div></div></body></html>`;
      const text = `You started a checkout at NIASEA but did not finish paying, so nothing has been charged.\n\n${items.map((i) => `${i.quantity} x ${i.product_name}${i.variant_label ? ` (${i.variant_label})` : ""}`).join("\n")}\n\nReturn to your cart: ${cart}\n\nThis is a one-time reminder.`;

      const ok = await sendEmail({ to: o.email, subject: "You left something in your NIASEA cart", html, text });
      if (ok) sent++;
      else await admin.from("orders").update({ abandoned_reminder_sent_at: null }).eq("id", o.id);
    } catch (e) {
      console.error("[abandonedCart] failed for order", o.id, e);
    }
  }
  return { checked: orders?.length ?? 0, sent };
}
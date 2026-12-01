import "server-only";
import { createAdminClient } from "./supabase/admin";
import { sendEmail } from "./email";
import { formatMoney } from "./money";
import { orderAccessToken } from "./orderToken";
import type { MarketCode } from "./markets";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function wrap(title: string, inner: string) {
  return `<!doctype html><html><body style="margin:0;background:#F4EFE7;font-family:Arial,Helvetica,sans-serif;color:#242321">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <div style="font-family:Georgia,serif;font-size:26px;letter-spacing:6px;margin-bottom:24px">NIASEA</div>
  <div style="background:#FFFFFF;padding:28px">
    <h1 style="font-family:Georgia,serif;font-weight:500;font-size:24px;margin:0 0 16px">${esc(title)}</h1>
    ${inner}
  </div>
  <p style="font-size:12px;color:#A69E91;margin-top:20px">NIASEA — Style Within Reach.</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0 0"><a href="${esc(href)}" style="background:#242321;color:#FFFFFF;padding:12px 22px;text-decoration:none;font-size:14px">${esc(label)}</a></p>`;

function orderLink(order: { id: string; order_number: string }) {
  return `${SITE()}/order/${encodeURIComponent(order.order_number)}?token=${orderAccessToken(order.id)}`;
}

/** Sends the confirmation once per order (atomic claim), plus an optional alert to the owner. */
export async function sendOrderConfirmation(orderId: string): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: o } = await admin
      .from("orders")
      .update({ confirmation_sent_at: new Date().toISOString() })
      .eq("id", orderId)
      .is("confirmation_sent_at", null)
      .select("*,order_items(*)")
      .maybeSingle();
    if (!o) return; // already sent (or order missing)

    const market = o.market_code as MarketCode;
    const m = (n: number) => formatMoney(n, market);
    const addr = o.shipping_address ?? {};
    const link = orderLink(o);

    const rows = (o.order_items as any[])
      .map(
        (i) => `<tr><td style="padding:6px 0">${esc(i.quantity)} × ${esc(i.product_name)}${i.variant_label ? ` (${esc(i.variant_label)})` : ""}</td>
<td style="padding:6px 0;text-align:right">${m(i.unit_price_minor * i.quantity)}</td></tr>`,
      )
      .join("");

    const html = wrap(
      `Thank you, your order ${o.order_number} is confirmed`,
      `<p style="font-size:14px;line-height:1.6;margin:0 0 16px">We have received your payment. We will email you again when your order ships.</p>
<table style="width:100%;font-size:14px;border-collapse:collapse">${rows}
<tr><td style="padding-top:10px;border-top:1px solid #eee">Subtotal</td><td style="padding-top:10px;border-top:1px solid #eee;text-align:right">${m(o.subtotal_minor)}</td></tr>
${o.discount_minor > 0 ? `<tr><td>Discount</td><td style="text-align:right">−${m(o.discount_minor)}</td></tr>` : ""}
<tr><td>Shipping</td><td style="text-align:right">${m(o.shipping_minor)}</td></tr>
${o.tax_minor > 0 ? `<tr><td>Tax</td><td style="text-align:right">${m(o.tax_minor)}</td></tr>` : ""}
<tr><td style="padding-top:6px;font-weight:bold">Total paid</td><td style="padding-top:6px;text-align:right;font-weight:bold">${m(o.total_minor)}</td></tr></table>
<p style="font-size:14px;line-height:1.6;margin:20px 0 0"><strong>Delivery address</strong><br>${esc(addr.full_name)}<br>${esc(addr.line1)} ${esc(addr.line2)}<br>${esc(addr.city)} ${esc(addr.region)} ${esc(addr.postal_code)}</p>
${button(link, "View your order")}
<p style="font-size:12px;color:#A69E91;margin-top:16px">This link is private. Anyone with it can see your order status.</p>`,
    );

    const text = `Thank you, your order ${o.order_number} is confirmed.\n\n${(o.order_items as any[])
      .map((i) => `${i.quantity} x ${i.product_name}${i.variant_label ? ` (${i.variant_label})` : ""} - ${m(i.unit_price_minor * i.quantity)}`)
      .join("\n")}\n\nTotal paid: ${m(o.total_minor)}\n\nView your order (private link): ${link}`;

    const sent = await sendEmail({ to: o.email, subject: `NIASEA order ${o.order_number} confirmed`, html, text });
    if (!sent) {
      // Release the claim so a later webhook or retry can try again.
      await admin.from("orders").update({ confirmation_sent_at: null }).eq("id", orderId);
      return;
    }

    const owner = process.env.ADMIN_NOTIFY_EMAIL;
    if (owner) {
      await sendEmail({
        to: owner,
        subject: `New paid order ${o.order_number} (${m(o.total_minor)})`,
        html: wrap(`New paid order ${o.order_number}`, `<p style="font-size:14px">${esc(o.email)} paid ${m(o.total_minor)}.</p>${button(`${SITE()}/admin/orders`, "Open admin orders")}`),
        text: `New paid order ${o.order_number}: ${o.email} paid ${m(o.total_minor)}. ${SITE()}/admin/orders`,
      });
    }
  } catch (e) {
    console.error("[email] order confirmation failed:", e);
  }
}

const STATUS_COPY: Record<string, { subject: string; heading: string; body: string }> = {
  shipped: { subject: "has shipped", heading: "Your order is on its way", body: "Your order has been shipped." },
  out_for_delivery: { subject: "is out for delivery", heading: "Your order is out for delivery", body: "Your order is out for delivery and should arrive soon." },
  delivered: { subject: "was delivered", heading: "Your order was delivered", body: "Your order has been marked as delivered. We hope you love it." },
};

export async function sendOrderStatusEmail(orderId: string, status: string): Promise<void> {
  try {
    const copy = STATUS_COPY[status];
    if (!copy) return;
    const admin = createAdminClient();
    const { data: o } = await admin.from("orders").select("*,shipments(carrier,tracking_number,tracking_url)").eq("id", orderId).maybeSingle();
    if (!o || !["paid", "partially_refunded"].includes(o.payment_status)) return;

    const link = orderLink(o);
    const ships = (o.shipments as any[]) ?? [];
    const trackHtml = ships
      .filter((s) => s.tracking_number)
      .map((s) => `<p style="font-size:14px;margin:12px 0 0">Tracking: ${esc(s.carrier)} ${s.tracking_url ? `<a href="${esc(s.tracking_url)}">${esc(s.tracking_number)}</a>` : esc(s.tracking_number)}</p>`)
      .join("");
    const trackText = ships.filter((s) => s.tracking_number).map((s) => `Tracking: ${s.carrier ?? ""} ${s.tracking_number}${s.tracking_url ? ` (${s.tracking_url})` : ""}`).join("\n");

    await sendEmail({
      to: o.email,
      subject: `NIASEA order ${o.order_number} ${copy.subject}`,
      html: wrap(copy.heading, `<p style="font-size:14px;line-height:1.6;margin:0">${esc(copy.body)} Order ${esc(o.order_number)}.</p>${trackHtml}${button(link, "View your order")}`),
      text: `${copy.heading}\n\nOrder ${o.order_number}. ${copy.body}\n${trackText}\n\nView your order: ${link}`,
    });
  } catch (e) {
    console.error("[email] status email failed:", e);
  }
}
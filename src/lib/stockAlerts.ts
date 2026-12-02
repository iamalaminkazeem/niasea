import "server-only";
import { createAdminClient } from "./supabase/admin";
import { sendEmail } from "./email";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Emails everyone waiting on a variant of this product that is now in stock.
 * Safe to call any time: it only sends to pending sign-ups whose variant has stock.
 * Never throws, so it can never break saving a product.
 */
export async function notifyRestocked(productId: string) {
  try {
    const admin = createAdminClient();
    const { data: alerts } = await admin
      .from("stock_alerts")
      .select("id,email,variant_id,product_id,product_variants(stock_qty,stock_status,is_active,size,colour,style,material),products(name,slug,status)")
      .eq("product_id", productId)
      .is("notified_at", null)
      .limit(500);

    for (const a of (alerts ?? []) as any[]) {
      const v = a.product_variants, p = a.products;
      if (!v || !p || p.status !== "published" || !v.is_active) continue;
      const inStock = v.stock_status === "preorder" || (v.stock_status === "in_stock" && v.stock_qty > 0);
      if (!inStock) continue;

      // claim first so two saves in a row never send twice
      const { data: claimed } = await admin.from("stock_alerts").update({ notified_at: new Date().toISOString() }).eq("id", a.id).is("notified_at", null).select("id");
      if (!claimed?.length) continue;

      const label = [v.size, v.colour, v.style, v.material].filter(Boolean).join(" / ");
      const url = `${SITE()}/product/${encodeURIComponent(p.slug)}`;
      const ok = await sendEmail({
        to: a.email,
        subject: `Back in stock: ${p.name}`,
        text: `Good news. ${p.name}${label ? ` (${label})` : ""} is back in stock at NIASEA.\n\n${url}\n\nStock is limited, so it may sell out again.`,
        html: `<div style="font-family:Arial,sans-serif;color:#242321;max-width:520px;margin:auto;padding:24px;background:#F4EFE7"><div style="font-family:Georgia,serif;font-size:24px;letter-spacing:5px;margin-bottom:16px">NIASEA</div><div style="background:#fff;padding:24px"><h1 style="font-family:Georgia,serif;font-weight:500;font-size:22px;margin:0 0 12px">Back in stock</h1><p><b>${esc(p.name)}</b>${label ? ` (${esc(label)})` : ""} is available again.</p><p><a href="${esc(url)}" style="background:#242321;color:#fff;padding:12px 22px;text-decoration:none;font-size:14px">View product</a></p><p style="font-size:12px;color:#A69E91">Stock is limited, so it may sell out again.</p></div></div>`,
      });
      // if the email could not be sent, put it back so the next restock tries again
      if (!ok) await admin.from("stock_alerts").update({ notified_at: null }).eq("id", a.id);
    }
  } catch (e) {
    console.error("[stockAlerts] failed:", e);
  }
}
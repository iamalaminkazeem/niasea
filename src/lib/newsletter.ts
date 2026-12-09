import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { sendEmail } from "./email";
import { listProducts, type CatalogProduct } from "./catalog";
import { formatMoney } from "./money";
import { ikUrl } from "./ikurl";
import { DEFAULT_MARKET, isMarket, type MarketCode } from "./markets";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Private unsubscribe token, derived from the email with a server secret (nothing extra to store). */
export function unsubscribeToken(email: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHmac("sha256", secret).update(`unsub:${email.toLowerCase()}`).digest("hex").slice(0, 32);
}
export function validUnsubscribeToken(email: string, token: string): boolean {
  const a = Buffer.from(unsubscribeToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
const unsubscribeUrl = (email: string) =>
  `${SITE()}/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;

// Four rotating themes, one per week, so the emails don't feel repetitive.
const THEMES = [
  { subject: "New arrivals just landed at NIASEA", heading: "Fresh in this week", intro: "New pieces have just landed. Take a look before you decide what to wear next." },
  { subject: "Have you seen these yet?", heading: "Have you seen these?", intro: "A few styles from our store that we think you'll like. Take a look when you have a minute." },
  { subject: "Still looking for your next favourite look?", heading: "Your next favourite look", intro: "We're still here, and so is a fresh selection of styles. Come and browse." },
  { subject: "You might be missing out on these", heading: "You might be missing out", intro: "Some of our newest styles are online now. Don't let them pass you by." },
];

function weekNumber(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.floor((d.getTime() - start) / (7 * 24 * 3600 * 1000));
}

function build(email: string, market: MarketCode, products: CatalogProduct[], theme: (typeof THEMES)[number]) {
  const cell = (p: CatalogProduct) => {
    const link = `${SITE()}/product/${encodeURIComponent(p.slug)}`;
    const img = p.imageUrl ? `<a href="${esc(link)}"><img src="${esc(ikUrl(p.imageUrl, 400))}" alt="${esc(p.imageAlt ?? p.name)}" width="240" style="display:block;width:100%;max-width:240px;height:auto"></a>` : "";
    const price = p.priceMinor != null ? `<div style="font-size:14px;color:#6b6358;margin-top:2px">${esc(formatMoney(p.priceMinor, market))}</div>` : "";
    return `<td valign="top" width="50%" style="padding:8px">${img}<div style="font-size:14px;margin-top:8px"><a href="${esc(link)}" style="color:#242321;text-decoration:none">${esc(p.name)}</a></div>${price}</td>`;
  };
  const rows: string[] = [];
  for (let i = 0; i < products.length; i += 2) rows.push(`<tr>${cell(products[i])}${products[i + 1] ? cell(products[i + 1]) : "<td></td>"}</tr>`);

  const unsub = unsubscribeUrl(email);
  const html = `<!doctype html><html><body style="margin:0;background:#F4EFE7;font-family:Arial,Helvetica,sans-serif;color:#242321"><div style="max-width:560px;margin:0 auto;padding:32px 20px"><div style="font-family:Georgia,serif;font-size:26px;letter-spacing:6px;margin-bottom:24px">NIASEA</div><div style="background:#fff;padding:28px"><h1 style="font-family:Georgia,serif;font-weight:500;font-size:24px;margin:0 0 12px">${esc(theme.heading)}</h1><p style="font-size:14px;line-height:1.6;margin:0 0 16px">${esc(theme.intro)}</p><table width="100%" style="border-collapse:collapse">${rows.join("")}</table><p style="margin:24px 0 0"><a href="${esc(SITE())}/shop" style="background:#242321;color:#fff;padding:12px 22px;text-decoration:none;font-size:14px">Shop now</a></p></div><p style="font-size:12px;color:#A69E91;margin-top:20px">NIASEA — Style Within Reach.<br>You are receiving this because you subscribed to our newsletter. <a href="${esc(unsub)}" style="color:#A69E91">Unsubscribe</a></p></div></body></html>`;
  const text = `${theme.heading}\n\n${theme.intro}\n\n${products.map((p) => `${p.name}${p.priceMinor != null ? ` - ${formatMoney(p.priceMinor, market)}` : ""}\n${SITE()}/product/${p.slug}`).join("\n\n")}\n\nShop now: ${SITE()}/shop\n\nUnsubscribe: ${unsub}`;
  return { html, text, unsub };
}

/**
 * Sends this week's newsletter. Each subscriber is emailed at most once per 5 days,
 * unsubscribed people are skipped, and the batch size is capped (Resend's free plan allows
 * 100 emails a day). Set NEWSLETTER_TEST_EMAIL to send ONLY to that address.
 */
export async function sendWeeklyNewsletter(): Promise<{ subscribers: number; sent: number; skippedNoProducts: number }> {
  const admin = createAdminClient();
  const theme = THEMES[weekNumber() % THEMES.length];
  const batch = Math.max(1, Number(process.env.NEWSLETTER_BATCH ?? 90));
  const test = process.env.NEWSLETTER_TEST_EMAIL?.trim().toLowerCase();
  const cutoff = new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString();

  let subs: { email: string; market_code: string | null }[] = [];
  if (test) {
    subs = [{ email: test, market_code: null }];
  } else {
    const { data } = await admin
      .from("newsletter_subscribers")
      .select("email,market_code")
      .is("unsubscribed_at", null)
      .or(`last_campaign_at.is.null,last_campaign_at.lt.${cutoff}`)
      .order("created_at", { ascending: true })
      .limit(batch);
    subs = data ?? [];
  }

  const cache = new Map<MarketCode, CatalogProduct[]>();
  const productsFor = async (m: MarketCode) => {
    if (!cache.has(m)) cache.set(m, (await listProducts({ market: m, limit: 4 })).products);
    return cache.get(m)!;
  };

  let sent = 0;
  let skippedNoProducts = 0;
  for (const s of subs) {
    try {
      const market: MarketCode = isMarket(s.market_code) ? s.market_code : DEFAULT_MARKET;
      const products = await productsFor(market);
      if (!products.length) { skippedNoProducts++; continue; }

      if (!test) {
        // claim first so the same person is never emailed twice
        const { data: claimed } = await admin
          .from("newsletter_subscribers")
          .update({ last_campaign_at: new Date().toISOString() })
          .eq("email", s.email)
          .is("unsubscribed_at", null)
          .or(`last_campaign_at.is.null,last_campaign_at.lt.${cutoff}`)
          .select("email");
        if (!claimed?.length) continue;
      }

      const { html, text, unsub } = build(s.email, market, products, theme);
      const ok = await sendEmail({
        to: s.email,
        subject: theme.subject,
        html,
        text,
        headers: { "List-Unsubscribe": `<${unsub}>` },
      });
      if (ok) sent++;
      else if (!test) await admin.from("newsletter_subscribers").update({ last_campaign_at: null }).eq("email", s.email);
    } catch (e) {
      console.error("[newsletter] failed for a subscriber", e);
    }
  }
  return { subscribers: subs.length, sent, skippedNoProducts };
}
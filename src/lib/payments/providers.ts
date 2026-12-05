import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export type InitResult = { redirectUrl: string };
export type VerifyResult = {
  paid: boolean;
  failed: boolean;
  amountMinor: number;
  currency: string;
  providerTxnId: string | null;
  reference: string | null;
};

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------------- Paystack (Nigeria, NGN) ----------------
export const paystack = {
  async init(p: { reference: string; email: string; amountMinor: number; returnUrl: string }): Promise<InitResult> {
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: p.email,
        amount: p.amountMinor, // kobo
        currency: "NGN",
        reference: p.reference,
        callback_url: p.returnUrl,
      }),
    });
    const json: any = await res.json();
    if (!res.ok || !json.status) throw new Error(json.message ?? "Paystack initialisation failed");
    return { redirectUrl: json.data.authorization_url };
  },
  async verify(reference: string): Promise<VerifyResult> {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      cache: "no-store",
    });
    const json: any = await res.json();
    const d = json?.data ?? {};
    return {
      paid: res.ok && d.status === "success",
      failed: res.ok && ["failed", "abandoned", "reversed"].includes(d.status),
      amountMinor: Number(d.amount ?? 0),
      currency: String(d.currency ?? ""),
      providerTxnId: d.id ? String(d.id) : null,
      reference: d.reference ?? reference,
    };
  },
  verifySignature(rawBody: string, signature: string | null) {
    if (!signature) return false;
    const hash = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY ?? "").update(rawBody).digest("hex");
    return safeEqual(hash, signature);
  },
};

// ---------------- Nomba (UK GBP, US USD; currency must be activated by Nomba on the account) ----------------
const NOMBA_BASE = () => process.env.NOMBA_BASE_URL ?? "https://api.nomba.com"; // sandbox: https://sandbox.nomba.com
let nombaToken: { value: string; expiresAt: number } | null = null;

async function nombaAccessToken(): Promise<string> {
  if (nombaToken && nombaToken.expiresAt - 60_000 > Date.now()) return nombaToken.value;
  const res = await fetch(`${NOMBA_BASE()}/v1/auth/token/issue`, {
    method: "POST",
    headers: { "Content-Type": "application/json", accountId: process.env.NOMBA_ACCOUNT_ID ?? "" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.NOMBA_CLIENT_ID,
      client_secret: process.env.NOMBA_CLIENT_SECRET,
    }),
    cache: "no-store",
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json.code !== "00" || !json.data?.access_token) throw new Error(json.description ?? "Nomba authentication failed");
  const exp = Date.parse(json.data.expiresAt);
  nombaToken = { value: json.data.access_token, expiresAt: Number.isFinite(exp) ? exp : Date.now() + 25 * 60_000 };
  return nombaToken.value;
}

export const nomba = {
  async init(p: { reference: string; email: string; amountMinor: number; currency: string; returnUrl: string }): Promise<InitResult> {
    const token = await nombaAccessToken();
    const res = await fetch(`${NOMBA_BASE()}/v1/checkout/order`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, accountId: process.env.NOMBA_ACCOUNT_ID ?? "", "Content-Type": "application/json" },
      body: JSON.stringify({
        order: {
          orderReference: p.reference, // our own reference (max 50 chars, must be unique)
          amount: (p.amountMinor / 100).toFixed(2), // Nomba takes naira as a string, e.g. "10000.00"
          currency: p.currency, // NGN, GBP or USD
          customerEmail: p.email,
          callbackUrl: p.returnUrl, // must be HTTPS
        },
        tokenizeCard: false,
      }),
      cache: "no-store",
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || json.code !== "00" || !json.data?.checkoutLink) throw new Error(json.description ?? "Nomba initialisation failed");
    return { redirectUrl: json.data.checkoutLink };
  },
  /** Looks the payment up by OUR reference; only status SUCCESS counts as paid. */
  async verify(reference: string): Promise<VerifyResult> {
    const token = await nombaAccessToken();
    const res = await fetch(`${NOMBA_BASE()}/v1/transactions/accounts/single?orderReference=${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${token}`, accountId: process.env.NOMBA_ACCOUNT_ID ?? "" },
      cache: "no-store",
    });
    const json: any = await res.json().catch(() => ({}));
    const d = json?.data ?? null;
    const status = String(d?.status ?? "").toUpperCase();
    return {
      paid: res.ok && json.code === "00" && status === "SUCCESS",
      failed: res.ok && json.code === "00" && ["FAILED", "FAILURE", "REVERSED"].includes(status),
      amountMinor: Math.round(Number(d?.amount ?? 0) * 100),
      currency: String(d?.currency ?? "").toUpperCase(),
      providerTxnId: d?.id ? String(d.id) : null,
      reference,
    };
  },
  /** HMAC-SHA256 (base64) over the colon-joined fields Nomba documents, keyed with the webhook signature key. */
  verifySignature(event: any, headers: Headers) {
    const sig = headers.get("nomba-signature") ?? headers.get("nomba-sig-value");
    const ts = headers.get("nomba-timestamp");
    const secret = process.env.NOMBA_WEBHOOK_SECRET;
    if (!sig || !ts || !secret) return false;
    const d = event?.data ?? {};
    const rc = d.transaction?.responseCode;
    const parts = [
      event?.event_type, event?.requestId, d.merchant?.userId, d.merchant?.walletId,
      d.transaction?.transactionId, d.transaction?.type, d.transaction?.time,
      rc === "null" || rc == null ? "" : rc, ts,
    ].map((v) => (v == null ? "" : String(v)));
    const expected = createHmac("sha256", secret).update(parts.join(":")).digest("base64");
    return safeEqual(expected.toLowerCase(), sig.trim().toLowerCase());
  },
};

// ---------------- Stripe (US USD, UK GBP) via Checkout Sessions ----------------
async function stripeFetch(path: string, init?: RequestInit) {
  return fetch(`https://api.stripe.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, ...(init?.headers ?? {}) },
    cache: "no-store",
  });
}

export const stripe = {
  async init(p: {
    reference: string;
    email: string;
    amountMinor: number;
    currency: string;
    orderNumber: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<InitResult> {
    const body = new URLSearchParams({
      mode: "payment",
      customer_email: p.email,
      client_reference_id: p.reference,
      success_url: p.successUrl, // must contain {CHECKOUT_SESSION_ID}
      cancel_url: p.cancelUrl,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": p.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(p.amountMinor),
      "line_items[0][price_data][product_data][name]": `NIASEA order ${p.orderNumber}`,
      "payment_intent_data[metadata][reference]": p.reference,
    });
    const res = await stripeFetch("/checkout/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": p.reference },
      body,
    });
    const json: any = await res.json();
    if (!res.ok) throw new Error(json?.error?.message ?? "Stripe initialisation failed");
    return { redirectUrl: json.url };
  },
  async verifySession(sessionId: string): Promise<VerifyResult> {
    const res = await stripeFetch(`/checkout/sessions/${encodeURIComponent(sessionId)}`);
    const s: any = await res.json();
    return {
      paid: res.ok && s.payment_status === "paid",
      failed: res.ok && s.status === "expired",
      amountMinor: Number(s.amount_total ?? 0),
      currency: String(s.currency ?? "").toUpperCase(),
      providerTxnId: typeof s.payment_intent === "string" ? s.payment_intent : null,
      reference: s.client_reference_id ?? null,
    };
  },
  verifySignature(rawBody: string, header: string | null, toleranceSec = 300) {
    if (!header) return false;
    const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
    const t = parts["t"];
    const v1 = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
    if (!t || !v1.length) return false;
    if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false;
    const expected = createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET ?? "").update(`${t}.${rawBody}`).digest("hex");
    return v1.some((sig) => safeEqual(expected, sig));
  },
};

export const siteUrl = SITE;
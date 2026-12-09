import "server-only";

/**
 * Sends an email through Resend's HTTP API (no extra package needed).
 * Returns true only if Resend accepted it. Never throws, so an email problem can
 * never break a payment.
 */
export async function sendEmail(p: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[email] RESEND_API_KEY is not set; email not sent:", p.subject);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "NIASEA <onboarding@resend.dev>",
        to: p.to,
        subject: p.subject,
        html: p.html,
        text: p.text,
        reply_to: p.replyTo,
        headers: p.headers,
      }),
    });
    if (!res.ok) {
      console.error("[email] Resend rejected the email:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("[email] Could not reach Resend:", e);
    return false;
  }
}
"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { allow } from "@/lib/rateLimit";

const Schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(10).max(4000),
});

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function submitContact(formData: FormData) {
  // Hidden field that real visitors never fill in; bots often do.
  if (String(formData.get("website") ?? "")) redirect("/contact?sent=1");

  if (!(await allow("contact-ip", 5, 3600))) redirect("/contact?error=You+have+sent+several+messages+recently.+Please+try+again+later");

  const parsed = Schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    message: formData.get("message"),
  });
  if (!parsed.success) redirect("/contact?error=Please+fill+in+your+name,+a+valid+email+and+a+message+of+at+least+10+characters");
  const { name, email, message } = parsed.data;

  const admin = createAdminClient();

  // Simple throttle: at most 3 messages per email per hour.
  const { count } = await admin
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
  if ((count ?? 0) >= 3) redirect("/contact?error=You+have+sent+several+messages+recently.+Please+try+again+later");

  const { error } = await admin.from("contact_messages").insert({ name, email, message });
  if (error) redirect("/contact?error=Sorry,+we+could+not+send+your+message.+Please+try+again");

  const owner = process.env.ADMIN_NOTIFY_EMAIL;
  if (owner) {
    await sendEmail({
      to: owner,
      replyTo: email,
      subject: `NIASEA contact message from ${name}`,
      html: `<p><strong>${esc(name)}</strong> (${esc(email)}) wrote:</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
      text: `${name} (${email}) wrote:\n\n${message}`,
    });
  }
  redirect("/contact?sent=1");
}
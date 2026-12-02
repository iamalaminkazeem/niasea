import type { Metadata } from "next";
import RichText from "@/components/RichText";
import { getPageRow } from "@/lib/pages";
import { submitContact } from "../actions/contact";

export const metadata: Metadata = { title: "Contact us", alternates: { canonical: "/contact" } };
export const dynamic = "force-dynamic";

export default async function Contact({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const sp = await searchParams;
  const row = await getPageRow("contact");
  const intro = row?.is_published ? row.body : "Questions about an order, a product or delivery? Send us a message and we will reply by email.";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">{row?.is_published ? row.title : "Contact us"}</h1>
      <div className="mt-6"><RichText text={intro} /></div>

      {sp.sent ? (
        <p className="mt-8 bg-white p-4 text-sm">Thank you. Your message has been sent and we will reply by email.</p>
      ) : (
        <form action={submitContact} className="mt-8 space-y-4">
          {sp.error && <p className="bg-white p-3 text-sm text-red-700">{sp.error}</p>}
          {/* Honeypot: hidden from people, visible to bots */}
          <div className="hidden" aria-hidden>
            <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <div><label className="label" htmlFor="name">Your name</label><input id="name" name="name" required maxLength={100} className="input" autoComplete="name" /></div>
          <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required maxLength={200} className="input" autoComplete="email" /></div>
          <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" rows={6} required minLength={10} maxLength={4000} className="input" /></div>
          <button className="btn w-full md:w-auto">Send message</button>
        </form>
      )}
    </div>
  );
}
"use client";

import { useState } from "react";

/** "Share this product": opens the phone's share sheet (WhatsApp, Instagram, etc.). Falls back to copying the link. */
export default function ShareButton({ title, text }: { title: string; text?: string }) {
  const [msg, setMsg] = useState("");

  async function share() {
    const url = window.location.origin + window.location.pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: text ?? title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMsg("Link copied");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return; // person closed the share sheet
      try { await navigator.clipboard.writeText(url); setMsg("Link copied"); } catch { setMsg("Could not share. Copy the link from the address bar."); }
    }
    setTimeout(() => setMsg(""), 3000);
  }

  return (
    <div className="mt-3">
      <button type="button" onClick={share} className="btn btn-outline flex w-full items-center justify-center gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
          <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
        </svg>
        Share this product
      </button>
      <p role="status" aria-live="polite" className="mt-1 text-center text-sm text-taupe">{msg}</p>
    </div>
  );
}
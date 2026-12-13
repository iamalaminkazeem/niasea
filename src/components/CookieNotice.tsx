"use client";

import { useEffect, useState } from "react";

const KEY = "niasea_cookie_notice_ok";

/** Informs visitors that only essential cookies are used. Remembers the choice in the browser. */
export default function CookieNotice({ learnHref }: { learnHref?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-taupe/30 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl">
          We use essential cookies to keep you signed in and to remember your cart and country.{" "}
          {learnHref && <a href={learnHref} className="underline">Learn more</a>}
        </p>
        <button
          type="button"
          className="btn py-2"
          onClick={() => {
            try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
            setShow(false);
          }}
        >
          OK
        </button>
      </div>
    </div>
  );
}
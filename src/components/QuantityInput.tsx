"use client";

import { useState } from "react";

/** Quantity with - / + buttons: easy to tap on a phone. Submits as a normal form field. */
export default function QuantityInput({ name = "quantity", min = 1, max = 20 }: { name?: string; min?: number; max?: number }) {
  const [n, setN] = useState(1);
  const set = (v: number) => setN(Math.min(max, Math.max(min, v)));
  return (
    <div className="inline-flex items-center border border-taupe bg-white">
      <button type="button" aria-label="Decrease quantity" onClick={() => set(n - 1)} disabled={n <= min} className="h-12 w-12 text-xl disabled:opacity-40">−</button>
      <input
        id="quantity" name={name} type="number" inputMode="numeric" min={min} max={max} value={n}
        onChange={(e) => set(parseInt(e.target.value || "1", 10) || min)}
        aria-label="Quantity"
        className="h-12 w-14 appearance-none border-x border-taupe/40 bg-white text-center text-base [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" aria-label="Increase quantity" onClick={() => set(n + 1)} disabled={n >= max} className="h-12 w-12 text-xl disabled:opacity-40">+</button>
    </div>
  );
}
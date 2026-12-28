"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProtectedImage from "./ProtectedImage";

type Item = { slug: string; name: string; image: string | null; price: string | null };
const KEY = "niasea_recent";

/** Remembers products this visitor looked at (on their own phone only) and shows them again. */
export default function RecentlyViewed({ current }: { current?: Item }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    try {
      let list: Item[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (!Array.isArray(list)) list = [];
      if (current) {
        list = [current, ...list.filter((i) => i.slug !== current.slug)].slice(0, 12);
        localStorage.setItem(KEY, JSON.stringify(list));
      }
      setItems(list.filter((i) => i.slug !== current?.slug).slice(0, 4));
    } catch { /* storage blocked: just show nothing */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.slug]);

  if (items.length === 0) return null;
  return (
    <section className={`mx-auto mt-16 max-w-7xl ${current ? "" : "px-4"}`} aria-label="Recently viewed">
      <h2 className="mb-6 text-3xl">Recently viewed</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((i) => (
          <Link key={i.slug} href={`/product/${i.slug}`} className="group block">
            <ProtectedImage src={i.image} alt={i.name} className="aspect-[3/4] bg-white transition-opacity group-hover:opacity-90" />
            <div className="mt-3 text-sm">
              <div className="truncate">{i.name}</div>
              {i.price && <div className="text-taupe">{i.price}</div>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
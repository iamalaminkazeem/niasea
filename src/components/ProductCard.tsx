import Link from "next/link";
import ProtectedImage from "./ProtectedImage";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";
import type { CatalogProduct } from "@/lib/catalog";

export default function ProductCard({ p, market }: { p: CatalogProduct; market: MarketCode }) {
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <ProtectedImage src={p.imageUrl} alt={p.imageAlt ?? p.name} className="aspect-[3/4] bg-white transition-opacity group-hover:opacity-90" />
      <div className="mt-3 text-sm">
        <div className="truncate">{p.name}</div>
        {p.priceMinor != null && <div className="text-taupe">{formatMoney(p.priceMinor, market)}</div>}
      </div>
    </Link>
  );
}

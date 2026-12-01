import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-24 bg-charcoal text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <div className="font-serif text-2xl tracking-[0.2em]">NIASEA</div>
          <p className="mt-2 text-sm text-taupe">Style Within Reach.</p>
        </div>
        <div className="text-sm">
          <div className="mb-2 text-taupe">Shop</div>
          <ul className="space-y-1">
            <li><Link href="/shop">All products</Link></li>
            <li><Link href="/shop?category=womens-clothing">Women</Link></li>
            <li><Link href="/shop?category=mens-clothing">Men</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 text-taupe">Payments</div>
          <p className="text-taupe">All orders are paid in full online before fulfilment. We do not offer pay on delivery.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-taupe">© {new Date().getFullYear()} NIASEA</div>
    </footer>
  );
}

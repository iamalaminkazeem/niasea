import Link from "next/link";
import { getPublishedPages } from "@/lib/pages";
import { PAGE_DEFAULTS } from "@/lib/pageDefaults";

export default async function Footer() {
  const published = await getPublishedPages();
  const live = (group: string) =>
    PAGE_DEFAULTS.filter((p) => p.group === group && p.slug !== "contact")
      .map((p) => ({ slug: p.slug, title: published.find((x) => x.slug === p.slug)?.title }))
      .filter((p): p is { slug: string; title: string } => !!p.title);

  const company = live("Company");
  const help = live("Help");
  const legal = live("Legal");

  return (
    <footer className="mt-24 bg-charcoal text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <div className="font-serif text-2xl tracking-[0.2em]">NIASEA</div>
          <p className="mt-2 text-sm text-taupe">Style Within Reach.</p>
          <p className="mt-4 text-xs text-taupe">
            All orders are paid in full online before fulfilment. We do not offer pay on delivery.
          </p>
        </div>
        <div className="text-sm">
          <div className="mb-2 text-taupe">Shop</div>
          <ul className="space-y-2">
            <li><Link href="/shop">All products</Link></li>
            <li><Link href="/shop?category=womens-clothing">Women</Link></li>
            <li><Link href="/shop?category=mens-clothing">Men</Link></li>
            <li><Link href="/shop?category=childrens-clothing">Kids</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="mb-2 text-taupe">Help</div>
          <ul className="space-y-2">
            <li><Link href="/track">Track my order</Link></li>
            <li><Link href="/contact">Contact us</Link></li>
            {help.map((p) => <li key={p.slug}><Link href={`/${p.slug}`}>{p.title}</Link></li>)}
          </ul>
        </div>
        <div className="text-sm">
          {(company.length > 0 || legal.length > 0) && (
            <>
              <div className="mb-2 text-taupe">Company</div>
              <ul className="space-y-2">
                {[...company, ...legal].map((p) => <li key={p.slug}><Link href={`/${p.slug}`}>{p.title}</Link></li>)}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-taupe">© {new Date().getFullYear()} NIASEA</div>
    </footer>
  );
}
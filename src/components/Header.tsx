import Link from "next/link";
import MarketSwitcher, { MarketBanner } from "./MarketSwitcher";
import MobileMenu from "./MobileMenu";
import { readCart } from "@/lib/cart";
import { getUser } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";

const NAV = [
  { label: "Women", href: "/shop?category=womens-clothing" },
  { label: "Men", href: "/shop?category=mens-clothing" },
  { label: "Kids", href: "/shop?category=childrens-clothing" },
  { label: "Baby", href: "/shop?category=baby-clothing-and-accessories" },
  { label: "Accessories", href: "/shop?category=bags-and-accessories" },
  { label: "Shop all", href: "/shop" },
];

export default async function Header() {
  const count = (await readCart()).reduce((s, c) => s + c.q, 0);
  const user = await getUser();
  const announcement = await getSiteContent<{ text?: string; active?: boolean }>("announcement");
  const accountHref = user ? "/account" : "/login";
  const accountLabel = user ? "Account" : "Sign in";

  return (
    <>
      {announcement?.active && announcement.text && (
        <div className="bg-charcoal px-4 py-2 text-center text-xs text-white">{announcement.text}</div>
      )}
      <MarketBanner />

      <header className="sticky top-0 z-40 border-b border-taupe/30 bg-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-2 md:flex md:justify-between md:gap-6 md:py-4">
          {/* Phone: menu button */}
          <div className="md:hidden">
            <MobileMenu>
              <nav className="flex flex-col">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="border-b border-taupe/30 py-4 font-serif text-2xl">
                    {n.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-5 flex flex-col text-sm">
                <Link href="/shop" className="py-3">Search products</Link>
                <Link href={accountHref} className="py-3">{accountLabel}</Link>
                <Link href="/cart" className="py-3">Cart ({count})</Link>
              </div>
              <div className="mt-6"><MarketSwitcher variant="list" /></div>
            </MobileMenu>
          </div>

          <Link href="/" className="text-center font-serif text-2xl tracking-[0.2em] md:text-3xl">NIASEA</Link>

          {/* Desktop: category links */}
          <nav className="hidden gap-6 text-sm md:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-taupe">{n.label === "Shop all" ? "All" : n.label}</Link>)}
          </nav>

          <div className="flex items-center justify-end gap-1 text-sm md:gap-5">
            <div className="hidden md:block"><MarketSwitcher /></div>
            <Link href="/shop" aria-label="Search" className="p-2.5 md:p-0">
              <svg className="md:hidden" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" />
              </svg>
              <span className="hidden md:inline">Search</span>
            </Link>
            <Link href={accountHref} className="hidden md:inline">{accountLabel}</Link>
            <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative -mr-2.5 p-2.5 md:mr-0 md:p-0">
              <svg className="md:hidden" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8a3 3 0 016 0" />
              </svg>
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-charcoal px-1 text-[10px] leading-none text-white md:hidden">
                  {count}
                </span>
              )}
              <span className="hidden md:inline">Cart ({count})</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

const LINKS = [
  ["Overview", "/admin"], ["Products", "/admin/products"], ["Categories", "/admin/categories"],
  ["Collections", "/admin/collections"], ["Suppliers", "/admin/suppliers"], ["Orders", "/admin/orders"],
  ["Payments", "/admin/payments"], ["Customers", "/admin/customers"], ["Inventory", "/admin/inventory"],
  ["Returns & refunds", "/admin/returns"], ["Reviews", "/admin/reviews"], ["Analytics", "/admin/analytics"], ["Promotions", "/admin/promotions"], ["Website & shipping", "/admin/content"],
  ["Pages", "/admin/pages"], ["Messages", "/admin/messages"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-[200px_1fr]">
      <nav className="flex gap-3 overflow-x-auto text-sm md:flex-col">
        {LINKS.map(([l, h]) => <Link key={h} href={h} className="whitespace-nowrap hover:underline">{l}</Link>)}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
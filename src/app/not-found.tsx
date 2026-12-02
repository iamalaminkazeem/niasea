import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-sm text-taupe">Error 404</p>
      <h1 className="mt-2 text-5xl">Page not found</h1>
      <p className="mt-4 text-taupe">The page you are looking for does not exist or has moved.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn">Go to homepage</Link>
        <Link href="/shop" className="btn btn-outline">Browse the shop</Link>
      </div>
    </div>
  );
}
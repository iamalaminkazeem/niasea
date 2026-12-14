import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieNotice from "@/components/CookieNotice";
import { getPublishedPages } from "@/lib/pages";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant" });
const dm = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://niasea.com";

export const viewport = { themeColor: "#242321" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "NIASEA — Style Within Reach", template: "%s | NIASEA" },
  description: "Curated international fashion, delivered across Nigeria. Style Within Reach.",
  alternates: { canonical: "/" },
  // Google Search Console: set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel to the code Google gives you.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
  openGraph: { siteName: "NIASEA", type: "website", url: SITE },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pages = await getPublishedPages();
  const cookieLink = pages.some((p) => p.slug === "cookie-notice") ? "/cookie-notice" : undefined;

  return (
    <html lang="en" className={`${cormorant.variable} ${dm.variable}`}>
      <body>
        <a href="#main" className="skip-link">Skip to main content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <CookieNotice learnHref={cookieLink} />
      </body>
    </html>
  );
}
import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant" });
const dm = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://niasea.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "NIASEA — Style Within Reach", template: "%s | NIASEA" },
  description: "Curated international fashion for Nigeria, the United States and the United Kingdom.",
  alternates: { canonical: "/" },
  openGraph: { siteName: "NIASEA", type: "website", url: SITE },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dm.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import RichText from "@/components/RichText";
import { getPageRow } from "@/lib/pages";
import { PAGE_DEFAULTS } from "@/lib/pageDefaults";

export const dynamic = "force-dynamic";

const isKnown = (slug: string) => slug !== "contact" && PAGE_DEFAULTS.some((p) => p.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isKnown(slug)) return {};
  const row = await getPageRow(slug);
  if (!row || !row.is_published) return {};
  return { title: row.title, alternates: { canonical: `/${slug}` } };
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isKnown(slug)) notFound();
  const row = await getPageRow(slug);
  if (!row || !row.is_published) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">{row.title}</h1>
      <p className="mt-2 text-xs text-taupe">Last updated {new Date(row.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
      <div className="mt-8"><RichText text={row.body} /></div>
    </article>
  );
}
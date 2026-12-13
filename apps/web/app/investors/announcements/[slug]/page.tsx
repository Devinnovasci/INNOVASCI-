import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { JsonProse } from "@/components/collaborations";
import { getAnnouncement } from "@/lib/investors";

export const revalidate = 300;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getAnnouncement(slug);
  if (!item) return { title: "Announcement not found", robots: { index: false, follow: false } };
  return { title: item.seoTitle || item.title, description: item.seoDescription || item.summary || undefined, alternates: { canonical: `/investors/announcements/${item.slug}` }, openGraph: { title: item.title, description: item.summary || undefined, type: "article" } };
}

export default async function InvestorAnnouncementPage({ params }: { params: Params }) {
  const { slug } = await params;
  const item = await getAnnouncement(slug);
  if (!item) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "NewsArticle", headline: item.title, datePublished: item.publicationDate, description: item.summary || undefined, publisher: { "@type": "Organization", name: "InnovaSci AI Labs" } }} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: "Announcements", href: "/investors/announcements" }, { label: item.title }]} />
      <article>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{item.category.replaceAll("_", " ")}{item.publicationDate ? ` · ${item.publicationDate.slice(0, 10)}` : ""}</p>
        <h1 className="mt-2 text-4xl font-semibold text-ink">{item.title}</h1>
        {item.summary ? <p className="mt-4 text-lg leading-relaxed text-ink-muted">{item.summary}</p> : null}
        <div className="mt-6">{item.fullContent ? <JsonProse value={item.fullContent} /> : null}</div>
        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          {item.branchName && item.branchSlug ? <Link className="rounded-full border border-line bg-white px-3 py-1.5 font-semibold text-brand-deep" href={`/branches#${item.branchSlug}`}>{item.branchName} →</Link> : null}
          {item.platformName && item.platformSlug ? <Link className="rounded-full border border-line bg-white px-3 py-1.5 font-semibold text-brand-deep" href={`/platforms/${item.platformSlug}`}>{item.platformName} →</Link> : null}
        </div>
      </article>
      <Link className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/investors/announcements">← All announcements</Link>
    </div>
  );
}

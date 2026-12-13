import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobList } from "@/components/careers";
import { searchJobs } from "@/lib/careers";

export const revalidate = 300;
type Params = Promise<{ "platform-slug": string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { "platform-slug": slug } = await params;
  const result = await searchJobs({ platform: slug, page: 1 });
  const platform = result.options.platforms.find((item) => item.slug === slug);
  if (!platform) return { title: "Platform careers not found", robots: { index: false, follow: false } };
  return { title: `${platform.name} Careers`, description: `Open positions working with ${platform.name}.`, alternates: { canonical: `/careers/platforms/${slug}` } };
}

export default async function PlatformCareersPage({ params }: { params: Params }) {
  const { "platform-slug": slug } = await params;
  const result = await searchJobs({ platform: slug, page: 1 });
  const platform = result.options.platforms.find((item) => item.slug === slug);
  if (!platform) notFound();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Platforms" }, { label: platform.name }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">{platform.name} Careers</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Open positions explicitly linked to {platform.name}.</p><Link className="mt-3 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/platforms/${slug}`}>Platform overview →</Link></div>
      <JobList jobs={result.jobs} empty="No open positions for this platform right now." />
    </div>
  );
}

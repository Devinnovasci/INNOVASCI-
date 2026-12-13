import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobList } from "@/components/careers";
import { searchJobs } from "@/lib/careers";

export const revalidate = 300;
type Params = Promise<{ "branch-slug": string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { "branch-slug": slug } = await params;
  const result = await searchJobs({ branch: slug, page: 1 });
  const branch = result.options.branches.find((item) => item.slug === slug);
  if (!branch) return { title: "Branch careers not found", robots: { index: false, follow: false } };
  return { title: `${branch.name} Careers`, description: `Open positions at ${branch.name}.`, alternates: { canonical: `/careers/branches/${slug}` } };
}

export default async function BranchCareersPage({ params }: { params: Params }) {
  const { "branch-slug": slug } = await params;
  const result = await searchJobs({ branch: slug, page: 1 });
  const branch = result.options.branches.find((item) => item.slug === slug);
  if (!branch) notFound();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Branches" }, { label: branch.name }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">{branch.name} Careers</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Open positions at {branch.name}.</p><Link className="mt-3 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/branches#${slug}`}>Branch overview →</Link></div>
      <JobList jobs={result.jobs} empty="No open positions for this branch right now." />
    </div>
  );
}

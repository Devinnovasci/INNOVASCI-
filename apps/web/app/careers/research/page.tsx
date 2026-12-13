import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobList } from "@/components/careers";
import { searchJobs } from "@/lib/careers";

export const revalidate = 300;
export const metadata: Metadata = { title: "Research Opportunities", description: "Research careers, scientific opportunities and joint research roles at InnovaSci.", alternates: { canonical: "/careers/research" } };

export default async function ResearchCareersPage() {
  const result = await searchJobs({ listing: "research_opportunity", page: 1 });
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Research Opportunities" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Research Opportunities</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Research careers and scientific opportunities published by InnovaSci. IIR&amp;D also lists research careers in the research hub.</p><Link className="mt-3 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/research/iird/careers">IIR&amp;D research careers →</Link></div>
      <JobList jobs={result.jobs} empty="No research opportunities are open right now. Join our Talent Community." />
      <Link className="inline-flex rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/careers/talent-community">Join the Talent Community →</Link>
    </div>
  );
}

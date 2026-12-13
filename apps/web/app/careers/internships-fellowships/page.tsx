import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobList } from "@/components/careers";
import { searchJobs } from "@/lib/careers";

export const revalidate = 300;
export const metadata: Metadata = { title: "Internships & Fellowships", description: "Internship and fellowship opportunities at InnovaSci AI Labs.", alternates: { canonical: "/careers/internships-fellowships" } };

export default async function EarlyCareersPage() {
  const result = await searchJobs({ page: 1 });
  const jobs = result.jobs.filter((job) => ["internship", "fellowship"].includes(job.listingKind));
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Internships & Fellowships" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Internships &amp; Fellowships</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Early-career research and technology opportunities. Only genuine, published openings appear.</p></div>
      <JobList jobs={jobs} empty="No internships or fellowships are open right now. Join our Talent Community." />
      <Link className="inline-flex rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/careers/talent-community">Join the Talent Community →</Link>
    </div>
  );
}

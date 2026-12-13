import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ApplicationForm, JobCard } from "@/components/careers";
import { JsonLd } from "@/components/json-ld";
import { getJob } from "@/lib/careers";

export const revalidate = 300;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getJob(slug);
  if (!data) return { title: "Position not found", robots: { index: false, follow: false } };
  return { title: data.job.title, description: data.job.shortDescription || undefined, alternates: { canonical: `/careers/jobs/${data.job.slug}` }, robots: data.job.isOpen ? undefined : { index: false, follow: true }, openGraph: { title: data.job.title, description: data.job.shortDescription || undefined, type: "website" } };
}

export default async function JobPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await getJob(slug);
  if (!data) notFound();
  const { job, questions, related } = data;
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "JobPosting", title: job.title, description: job.fullDescription || job.shortDescription || "", datePosted: job.publishedAt, validThrough: job.applicationDeadline || undefined, employmentType: job.employmentType.toUpperCase(), hiringOrganization: { "@type": "Organization", name: job.branchName }, jobLocationType: job.workMode === "remote" ? "TELECOMMUTE" : undefined, jobLocation: job.workMode !== "remote" && job.locationLabel ? { "@type": "Place", address: job.locationLabel } : undefined, identifier: { "@type": "PropertyValue", name: "InnovaSci", value: job.id }, directApply: true, ...(job.salaryVisibility && job.compensationText ? { baseSalary: { "@type": "MonetaryAmount", value: job.compensationText } } : {}) }} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Open Positions", href: "/careers/jobs" }, { label: job.title }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">{job.careerAreaName}{job.departmentName ? ` · ${job.departmentName}` : ""}</p><h1 className="mt-3 text-4xl font-semibold text-ink">{job.title}</h1><p className="mt-3 text-sm text-ink-muted">{job.branchName}{job.locationLabel ? ` · ${job.locationLabel}` : ""} · {job.employmentType.replaceAll("_", " ")} · {job.workMode.replaceAll("_", " ")} · {job.experienceLevel}</p>{!job.isOpen ? <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">This position is closed. The listing remains available for reference and is excluded from search and the sitemap.</p> : null}</div>
      <section><h2 className="text-2xl font-semibold text-ink">About the Role</h2>{job.fullDescription ? <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{job.fullDescription}</p> : <p className="mt-3 text-sm text-ink-muted">No published description yet.</p>}</section>
      {job.responsibilities ? <section><h2 className="text-2xl font-semibold text-ink">Responsibilities</h2><p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{job.responsibilities}</p></section> : null}
      <section><h2 className="text-2xl font-semibold text-ink">Qualifications</h2><div className="mt-3 grid gap-5 md:grid-cols-2"><div><h3 className="font-semibold">Required</h3>{job.requiredQualifications ? <p className="mt-1 whitespace-pre-line text-sm text-ink-muted">{job.requiredQualifications}</p> : <p className="mt-1 text-sm text-ink-muted">No published items yet.</p>}</div><div><h3 className="font-semibold">Preferred</h3>{job.preferredQualifications ? <p className="mt-1 whitespace-pre-line text-sm text-ink-muted">{job.preferredQualifications}</p> : <p className="mt-1 text-sm text-ink-muted">No published items yet.</p>}</div></div></section>
      {job.technicalSkills.length > 0 || job.scientificSkills.length > 0 ? <section><h2 className="text-2xl font-semibold text-ink">Skills</h2><div className="mt-3 flex flex-wrap gap-2">{job.technicalSkills.map((skill) => <span key={`tech-${skill}`} className="rounded-full bg-muted px-2.5 py-1 text-xs">{skill}</span>)}{job.scientificSkills.map((skill) => <span key={`sci-${skill}`} className="rounded-full bg-muted px-2.5 py-1 text-xs">{skill}</span>)}</div></section> : null}
      {job.whatYoullBuild ? <section><h2 className="text-2xl font-semibold text-ink">What You&apos;ll Build</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{job.whatYoullBuild}</p></section> : null}
      {job.whoYoullWorkWith ? <section><h2 className="text-2xl font-semibold text-ink">Who You&apos;ll Work With</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{job.whoYoullWorkWith}</p></section> : null}
      {job.reportingStructure ? <section><h2 className="text-2xl font-semibold text-ink">Reporting Structure</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{job.reportingStructure}</p></section> : null}
      {job.salaryVisibility && job.compensationText ? <section><h2 className="text-2xl font-semibold text-ink">Compensation</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{job.compensationText}</p></section> : null}
      {job.applicationRequirements ? <section><h2 className="text-2xl font-semibold text-ink">Application Requirements</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{job.applicationRequirements}</p></section> : null}
      {job.isOpen ? <section id="apply"><h2 className="text-2xl font-semibold text-ink">Apply</h2><p className="mt-2 text-sm text-ink-muted">Applications are accepted only through this structured form. No email-CV path exists.</p><ApplicationForm job={job} questions={questions} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></section> : null}
      {related.length > 0 ? <section><h2 className="text-2xl font-semibold text-ink">Related Opportunities</h2><ul className="mt-4 grid gap-5 md:grid-cols-2">{related.map((item) => <JobCard key={item.id} job={item} />)}</ul></section> : null}
      <Link className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/careers/jobs">← All open positions</Link>
    </div>
  );
}

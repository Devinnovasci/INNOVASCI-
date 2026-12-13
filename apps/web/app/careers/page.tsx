import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { BenefitsGrid, BranchCareerCards, CareerAreaGrid, JobList, LifeGallery, PeopleGrid, PlatformCareerCards } from "@/components/careers";
import { JsonLd } from "@/components/json-ld";
import { getCareersLanding, type CareerSection } from "@/lib/careers";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Careers",
  description: "Build the future of science with InnovaSci AI Labs. Explore jobs, research opportunities, internships and fellowships.",
  alternates: { canonical: "/careers" },
  openGraph: { title: "Careers at InnovaSci AI Labs", description: "Build the future of science with InnovaSci.", url: "/careers", type: "website" },
};

function section(sections: CareerSection[], type: string) { return sections.find((item) => item.type === type); }
function text(data: Record<string, unknown>, key: string) { const value = data[key]; return typeof value === "string" ? value : ""; }
function strings(data: Record<string, unknown>, key: string) { return Array.isArray(data[key]) ? (data[key] as unknown[]).filter((item): item is string => typeof item === "string") : []; }

export default async function CareersPage() {
  const { sections, areas, jobs, platforms, branches, life, people, benefits } = await getCareersLanding();
  const hero = section(sections, "hero");
  const heroData = hero?.data ?? {};
  const openJobs = jobs.filter((job) => job.isOpen && job.listingKind === "job");
  const research = jobs.filter((job) => job.isOpen && job.listingKind === "research_opportunity");
  const early = jobs.filter((job) => job.isOpen && ["internship", "fellowship"].includes(job.listingKind));
  const platformCounts = platforms.map((platform) => ({ slug: String(platform.platform_slug), name: String(platform.platform_name), count: jobs.filter((job) => job.platformSlugs.includes(String(platform.platform_slug))).length })).filter((platform) => platform.count > 0);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: "InnovaSci AI Labs", url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai" }} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Careers" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{text(heroData, "eyebrow") || "CAREERS"}</p>
          <h1 className="mt-3 max-w-5xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{text(heroData, "heading") || "Build the future of science with InnovaSci"}</h1>
          {text(heroData, "body") ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{text(heroData, "body")}</p> : null}
          <div className="mt-7 flex flex-wrap gap-3"><Link className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href={text(heroData, "primary_cta_href") || "/careers/jobs"}>{text(heroData, "primary_cta_label") || "View Open Positions"} →</Link><Link className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10" href={text(heroData, "secondary_cta_href") || "/careers/research"}>{text(heroData, "secondary_cta_label") || "Explore Research Opportunities"} →</Link></div>
          {strings(heroData, "strip").length > 0 ? <ul className="mt-8 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">{strings(heroData, "strip").map((item) => <li key={item} className="rounded-full border border-white/25 px-3 py-1.5">{item}</li>)}</ul> : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <section data-career-section="why"><h2 className="text-2xl font-semibold text-ink">WHY INNOVASCI</h2><p className="mt-3 max-w-measure text-sm text-ink-muted">Scientific impact, AI-native research, interdisciplinary collaboration, autonomous and computational science, a research-to-technology environment, global collaboration and continuous learning.</p></section>
        <section data-career-section="career_areas"><h2 className="text-2xl font-semibold text-ink">CAREER AREAS</h2><CareerAreaGrid areas={areas} jobs={openJobs} /></section>
        <section data-career-section="open_positions"><div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">OPEN POSITIONS</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/careers/jobs">Search all jobs →</Link></div><JobList jobs={openJobs.slice(0, 6)} /></section>
        <section data-career-section="research_opportunities"><div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">RESEARCH OPPORTUNITIES</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/careers/research">All research opportunities →</Link></div><JobList jobs={research.slice(0, 6)} empty="No research opportunities are open right now. Join our Talent Community." /><p className="mt-3 text-sm text-ink-muted">Research careers are also listed at <Link className="font-semibold text-brand-deep hover:text-brand-electric" href="/research/iird/careers">IIR&amp;D careers</Link>.</p></section>
        <section data-career-section="internships_fellowships"><div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">INTERNSHIPS &amp; FELLOWSHIPS</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/careers/internships-fellowships">All early-career opportunities →</Link></div><JobList jobs={early.slice(0, 6)} empty="No internships or fellowships are open right now. Join our Talent Community." /></section>
        <section data-career-section="platforms"><h2 className="text-2xl font-semibold text-ink">WORK WITH OUR PLATFORMS</h2><PlatformCareerCards platforms={platformCounts} /></section>
        <section data-career-section="branches"><h2 className="text-2xl font-semibold text-ink">WORK WITH OUR BRANCHES</h2><BranchCareerCards branches={branches} /></section>
        <section data-career-section="life"><h2 className="text-2xl font-semibold text-ink">LIFE AT INNOVASCI</h2><LifeGallery items={life} /></section>
        <section data-career-section="people"><h2 className="text-2xl font-semibold text-ink">OUR PEOPLE</h2><PeopleGrid people={people} /></section>
        <section data-career-section="talent_community" className="rounded-lg border border-line bg-white p-6"><h2 className="text-2xl font-semibold text-ink">{text(section(sections, "talent_community")?.data ?? {}, "heading") || "DON'T SEE YOUR ROLE?"}</h2><p className="mt-3 max-w-measure text-sm text-ink-muted">Join our private Talent Community and tell us what you want to build. This is not an application to a specific job.</p><Link className="mt-4 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/careers/talent-community">Join the Talent Community →</Link></section>
        <section data-career-section="benefits"><h2 className="text-2xl font-semibold text-ink">WHAT WE OFFER</h2><BenefitsGrid benefits={benefits} /></section>
        <section data-career-section="contact" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-10 text-white sm:px-10"><h2 className="text-2xl font-semibold">CONTACT</h2><p className="mt-3 max-w-measure text-sm text-white/85">Questions about a role or the application process? Contact the InnovaSci team.</p><Link className="mt-5 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href="/contact">Contact InnovaSci →</Link></section>
      </div>
    </>
  );
}

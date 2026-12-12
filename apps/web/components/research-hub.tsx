import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import {
  DepartmentCard,
  LaboratoryCard,
  PublicationItem,
  ResearchImpactGrid,
  ResearchIpCard,
  ResearchPartnershipCard,
  ResearchProgramCard,
  ResearchProjectCard,
  ResearchResourceItem,
  ResearchTechnologyCard,
  ResearcherCard,
} from "@/components/research-cards";
import { RESEARCH_PROJECT_STATE_LABELS, labelFor } from "@/lib/research-labels";
import type { ResearchLanding, ResearchLink } from "@/lib/research";

function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
function text(data: Record<string, unknown>, key: string): string {
  return typeof data[key] === "string" ? (data[key] as string) : "";
}
function cta(value: unknown): { label: string; href: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  return typeof item.label === "string" && typeof item.href === "string" ? { label: item.label, href: item.href } : null;
}
function SectionHeading({ id, title, body }: { id: string; title: string; body?: string }) {
  return (
    <div>
      <h2 id={id} className="text-2xl font-semibold text-ink">{title}</h2>
      {body ? <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">{body}</p> : null}
    </div>
  );
}
function ResearchNav({ links }: { links: ResearchLink[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label="Research sections" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface hover:text-brand-deep">
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
function CtaButtons({ primary, secondary }: { primary: { label: string; href: string } | null; secondary: { label: string; href: string } | null }) {
  if (!primary && !secondary) return null;
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      {[primary, secondary].filter(Boolean).map((item) => (
        <Link key={item!.href} href={item!.href} className={item === primary ? "rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" : "rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"}>
          {item!.label}
        </Link>
      ))}
    </div>
  );
}

export function ResearchHub({ landing }: { landing: ResearchLanding }) {
  const { sections, departments, laboratories, programs, projects, researchers, publications, resources, technologies, intellectualProperty, partnerships, impact, impactConfig, navigation } = landing;
  const hero = sectionData(sections.hero?.content);
  const overview = sectionData(sections.overview?.content);
  const institute = sectionData(sections.institute?.content);
  const ctaContent = sectionData(sections.cta?.content);
  const heroPrimary = cta(hero.primary_cta);
  const heroSecondary = cta(hero.secondary_cta);
  const ctaPrimary = cta(ctaContent.primary_cta);
  const ctaSecondary = cta(ctaContent.secondary_cta);
  const pillars = Array.isArray(overview.pillars)
    ? overview.pillars.flatMap((pillar) => {
        if (!pillar || typeof pillar !== "object" || Array.isArray(pillar)) return [];
        const item = pillar as Record<string, unknown>;
        return typeof item.title === "string" && typeof item.body === "string" ? [{ title: item.title, body: item.body }] : [];
      })
    : [];
  const domains = Array.isArray(institute.domains) ? institute.domains.filter((domain): domain is string => typeof domain === "string") : [];
  const projectStates = [...new Set(projects.map((project) => project.state))];
  const labGroups = new Map<string, typeof laboratories>();
  for (const laboratory of laboratories) {
    const group = laboratory.domain_group ?? "Laboratories";
    labGroups.set(group, [...(labGroups.get(group) ?? []), laboratory]);
  }
  const hasAny =
    Boolean(sections.hero || sections.overview || sections.institute || sections.impact || sections.cta) ||
    departments.length + laboratories.length + programs.length + projects.length + researchers.length +
      publications.length + resources.length + technologies.length + intellectualProperty.length + partnerships.length > 0;

  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Research" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{text(hero, "eyebrow") || "RESEARCH & DEVELOPMENT"}</p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{text(hero, "headline") || "Research that moves from question to impact"}</h1>
          <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{text(hero, "statement") || "Explore the published research of the InnovaSci Institute of Research & Development."}</p>
          <CtaButtons primary={heroPrimary} secondary={heroSecondary} />
        </div>
      </section>
      <ResearchNav links={navigation.links} />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {!hasAny ? <EmptyState title="Research will be published here once confirmed" message="Research records appear only after they are published in the Research Management System." /> : null}
        {overview.heading || overview.body || pillars.length > 0 ? (
          <section aria-labelledby="research-overview-heading" className="space-y-6">
            <SectionHeading id="research-overview-heading" title={text(overview, "heading") || "Research overview"} body={text(overview, "body")} />
            {pillars.length > 0 ? (
              <ul className="grid gap-4 md:grid-cols-3">
                {pillars.map((pillar) => (
                  <li key={pillar.title} className="rounded-lg border border-line bg-white p-5">
                    <h3 className="text-base font-semibold text-ink">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{pillar.body}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
        {institute.institute_name ? (
          <section aria-labelledby="research-institute-heading" className="space-y-6">
            <SectionHeading id="research-institute-heading" title={text(institute, "institute_name")} body={text(institute, "strategy")} />
            <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
              <div className="grid gap-4 md:grid-cols-2">
                {text(institute, "mission") ? <div className="rounded-lg border border-line bg-white p-5"><h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Mission</h3><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text(institute, "mission")}</p></div> : null}
                {text(institute, "vision") ? <div className="rounded-lg border border-line bg-white p-5"><h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Vision</h3><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text(institute, "vision")}</p></div> : null}
                {text(institute, "infrastructure") ? <div className="rounded-lg border border-line bg-white p-5 md:col-span-2"><h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Infrastructure</h3><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text(institute, "infrastructure")}</p></div> : null}
              </div>
              <div className="rounded-lg border border-line bg-white p-5">
                {domains.length > 0 ? <><h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Research domains</h3><ul className="mt-3 flex flex-wrap gap-2">{domains.map((domain) => <li key={domain} className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-muted">{domain}</li>)}</ul></> : null}
                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <div><dt className="text-xs text-ink-muted">Departments</dt><dd className="text-xl font-semibold text-brand-navy">{departments.length}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Laboratories</dt><dd className="text-xl font-semibold text-brand-navy">{laboratories.length}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Programs</dt><dd className="text-xl font-semibold text-brand-navy">{programs.length}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Researchers</dt><dd className="text-xl font-semibold text-brand-navy">{researchers.length}</dd></div>
                </dl>
                {text(institute, "about_href") ? <Link href={text(institute, "about_href")} className="mt-5 inline-block text-sm font-semibold text-brand-deep hover:underline">About IIR&amp;D</Link> : null}
              </div>
            </div>
          </section>
        ) : null}
        {departments.length > 0 ? (
          <section aria-labelledby="research-departments-heading" className="space-y-6">
            <SectionHeading id="research-departments-heading" title="Departments" body="Research departments and their published areas, laboratories, programs, researchers and publications." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{departments.slice(0, 6).map((department) => <li key={department.id}><DepartmentCard department={department} /></li>)}</ul>
            <Link href="/research/departments" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all departments</Link>
          </section>
        ) : null}
        {laboratories.length > 0 ? (
          <section aria-labelledby="research-laboratories-heading" className="space-y-6">
            <SectionHeading id="research-laboratories-heading" title="Laboratories" body="Laboratory capability grouped by research domain. Platform chips show what each laboratory uses." />
            <div className="space-y-8">
              {[...labGroups.entries()].map(([group, labs]) => (
                <div key={group}>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">{group}</h3>
                  <ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{labs.slice(0, 6).map((laboratory) => <li key={laboratory.id}><LaboratoryCard laboratory={laboratory} /></li>)}</ul>
                </div>
              ))}
            </div>
            <Link href="/research/laboratories" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all laboratories</Link>
          </section>
        ) : null}
        {programs.length > 0 ? (
          <section aria-labelledby="research-programs-heading" className="space-y-6">
            <SectionHeading id="research-programs-heading" title="Research programs" body="Programs connect departmental expertise to projects and translation." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{programs.slice(0, 6).map((program) => <li key={program.id}><ResearchProgramCard program={program} /></li>)}</ul>
            <Link href="/research/programs" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all research programs</Link>
          </section>
        ) : null}
        {projects.length > 0 ? (
          <section aria-labelledby="research-projects-heading" className="space-y-6">
            <SectionHeading id="research-projects-heading" title="Research projects" body="Published projects, their state and the department, program and laboratory they connect." />
            {projectStates.length > 0 ? <ul className="flex flex-wrap gap-2" aria-label="Filter projects by state">{projectStates.map((state) => <li key={state}><Link href={`/research/projects?state=${state}`} className="inline-flex rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-brand-deep hover:text-brand-deep">{labelFor(RESEARCH_PROJECT_STATE_LABELS, state)}</Link></li>)}</ul> : null}
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{projects.slice(0, 6).map((project) => <li key={project.id}><ResearchProjectCard project={project} /></li>)}</ul>
            <Link href="/research/projects" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all research projects</Link>
          </section>
        ) : null}
        {researchers.length > 0 ? (
          <section aria-labelledby="research-researchers-heading" className="space-y-6">
            <SectionHeading id="research-researchers-heading" title="Researchers" body="Published, consented researcher profiles across departments and laboratories." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{researchers.slice(0, 6).map((researcher) => <li key={researcher.id}><ResearcherCard researcher={researcher} /></li>)}</ul>
            <Link href="/research/researchers" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all researchers</Link>
          </section>
        ) : null}
        {publications.length > 0 ? (
          <section aria-labelledby="research-publications-heading" className="space-y-6">
            <SectionHeading id="research-publications-heading" title="Publications" body="Search published outputs by title, author, department, laboratory, research area, year and publication type." />
            <div className="grid gap-4 md:grid-cols-2">{publications.slice(0, 4).map((publication) => <PublicationItem key={publication.id} publication={publication} />)}</div>
            <div className="flex flex-wrap gap-4 text-sm font-semibold">
              <Link href="/research/publications" className="text-brand-deep hover:underline">Search all publications</Link>
              <Link href="/research/publications?type=peer_reviewed" className="text-brand-deep hover:underline">Peer-reviewed articles</Link>
            </div>
          </section>
        ) : null}
        {resources.length > 0 ? (
          <section aria-labelledby="research-resources-heading" className="space-y-6">
            <SectionHeading id="research-resources-heading" title="Scientific resources" body="Datasets, benchmarks, tools and protocols published by IIR&D." />
            <ul className="grid gap-4 md:grid-cols-2">{resources.slice(0, 6).map((resource) => <li key={resource.id}><ResearchResourceItem resource={resource} /></li>)}</ul>
            <Link href="/research/resources" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all scientific resources</Link>
          </section>
        ) : null}
        {technologies.length > 0 ? (
          <section aria-labelledby="research-technologies-heading" className="space-y-6">
            <SectionHeading id="research-technologies-heading" title="Technology & innovation" body="Research technologies and the platforms they build on." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{technologies.slice(0, 6).map((technology) => <li key={technology.id}><ResearchTechnologyCard technology={technology} /></li>)}</ul>
            <Link href="/research/technologies" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all technologies</Link>
          </section>
        ) : null}
        {intellectualProperty.length > 0 ? (
          <section aria-labelledby="research-ip-heading" className="space-y-6">
            <SectionHeading id="research-ip-heading" title="Intellectual property" body="Published patents, applications and licensed technologies." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{intellectualProperty.slice(0, 6).map((item) => <li key={item.id}><ResearchIpCard item={item} /></li>)}</ul>
            <Link href="/research/ip" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View all intellectual property</Link>
          </section>
        ) : null}
        {partnerships.length > 0 ? (
          <section aria-labelledby="research-partnerships-heading" className="space-y-6">
            <SectionHeading id="research-partnerships-heading" title="Partnerships" body="Published research collaborations and partner organisations." />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{partnerships.slice(0, 6).map((partnership) => <li key={partnership.id}><ResearchPartnershipCard partnership={partnership} /></li>)}</ul>
            <div className="flex flex-wrap gap-4">
              <Link href="/research/partnerships" className="text-sm font-semibold text-brand-deep hover:underline">View all partnerships</Link>
              <Link href="/collaborations" className="text-sm font-semibold text-brand-deep hover:underline">Explore collaborations</Link>
            </div>
          </section>
        ) : null}
        {navigation.opportunities.length > 0 ? (
          <section aria-labelledby="research-opportunities-heading" className="space-y-6">
            <SectionHeading id="research-opportunities-heading" title="Research opportunities" body="Research positions, fellowships and collaboration routes across IIR&D." />
            <ul className="grid gap-4 md:grid-cols-2">{navigation.opportunities.map((opportunity) => (
              <li key={`${opportunity.label}-${opportunity.href}`} className="rounded-lg border border-line bg-white p-5">
                <h3 className="text-base font-semibold text-ink">{opportunity.label}</h3>
                {opportunity.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{opportunity.description}</p> : null}
                <Link href={opportunity.href} className="mt-3 inline-block text-sm font-semibold text-brand-deep hover:underline">Explore opportunity</Link>
              </li>
            ))}</ul>
          </section>
        ) : null}
        {impactConfig.metrics.some((metric) => metric.enabled) ? (
          <section aria-labelledby="research-impact-heading" className="space-y-6">
            <SectionHeading id="research-impact-heading" title={text(sectionData(sections.impact?.content), "heading") || "Research impact"} body={text(sectionData(sections.impact?.content), "description")} />
            <ResearchImpactGrid rows={impact} config={impactConfig} />
            <Link href="/research/impact" className="inline-block text-sm font-semibold text-brand-deep hover:underline">View research impact</Link>
          </section>
        ) : null}
        {text(ctaContent, "heading") ? (
          <section aria-labelledby="research-cta-heading" className="rounded-xl bg-brand-navy p-8 text-white lg:p-10">
            <h2 id="research-cta-heading" className="text-2xl font-semibold">{text(ctaContent, "heading")}</h2>
            {text(ctaContent, "body") ? <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/80">{text(ctaContent, "body")}</p> : null}
            <CtaButtons primary={ctaPrimary} secondary={ctaSecondary} />
          </section>
        ) : null}
      </div>
    </>
  );
}

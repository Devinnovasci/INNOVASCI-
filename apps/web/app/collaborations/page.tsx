import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CaseStudyCard, PartnerCard, PartnershipEcosystem, ProjectCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import {
  ctaLinks,
  getCollaborationsLanding,
  listField,
  sectionData,
  textField,
  type CollaborationSection,
} from "@/lib/collaborations";
import { buildCollaborationsCollectionJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { page, sections } = await getCollaborationsLanding();
  const hero = sections.find((section) => section.type === "collab_hero");
  const data = sectionData(hero);
  const title = page?.title || "Collaborations & Partnerships";
  const description = textField(data, "body") || "InnovaSci scientific, technological and commercial collaborations.";
  return {
    title,
    description,
    alternates: { canonical: "/collaborations" },
    openGraph: { title, description, url: "/collaborations", type: "website" },
  };
}

function sectionByType(sections: CollaborationSection[], type: string) {
  return sections.find((section) => section.type === type);
}

function Heading({ section, fallback }: { section: CollaborationSection | undefined; fallback: string }) {
  const data = sectionData(section);
  return <h2 className="text-2xl font-semibold text-ink">{textField(data, "heading") || fallback}</h2>;
}

export default async function CollaborationsPage() {
  const { sections, partners, areas, models, projects, caseStudies, collaborations } = await getCollaborationsLanding();
  const hero = sectionByType(sections, "collab_hero");
  const heroData = sectionData(hero);
  const why = sectionByType(sections, "collab_why");
  const whyItems = listField(sectionData(why), "items");
  const contact = sectionByType(sections, "contact");
  const contactData = sectionData(contact);
  const modelCounts = new Map<string, number>();
  for (const collaboration of collaborations) modelCounts.set(collaboration.modelSlug, (modelCounts.get(collaboration.modelSlug) ?? 0) + 1);
  const areaPartners = new Map<string, Set<string>>();
  for (const collaboration of collaborations) {
    if (!collaboration.areaSlug) continue;
    const set = areaPartners.get(collaboration.areaSlug) ?? new Set<string>();
    set.add(collaboration.partnerId);
    areaPartners.set(collaboration.areaSlug, set);
  }
  const areaCounts = new Map(areas.map((area) => [String(area.slug), areaPartners.get(String(area.slug))?.size ?? 0]));
  const statusGroups = ["active", "completed", "upcoming", "archived"] as const;

  return (
    <>
      <JsonLd data={buildCollaborationsCollectionJsonLd(partners)} />
      <section data-collaboration-section="collab_hero" className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{textField(heroData, "eyebrow") || "COLLABORATIONS & PARTNERSHIPS"}</p>
          <h1 className="mt-3 max-w-5xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{textField(heroData, "heading") || "COLLABORATIONS & PARTNERSHIPS"}</h1>
          {textField(heroData, "body") ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{textField(heroData, "body")}</p> : null}
          <div className="mt-7 flex flex-wrap gap-3">
            {ctaLinks(heroData).map((link) => <Link key={link.href} href={link.href} className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">{link.label} →</Link>)}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        <section data-collaboration-section="collab_why">
          <Heading section={why} fallback="WHY WE COLLABORATE" />
          {whyItems.length === 0 ? <div className="mt-5"><EmptyState title="Collaboration principles will be published" message="The approved reasons to collaborate appear here." /></div> : (
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{whyItems.map((item) => <li key={item} className="rounded-lg border border-line bg-white p-4 text-sm font-medium">{item}</li>)}</ul>
          )}
        </section>

        <section data-collaboration-section="partners">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><Heading section={sectionByType(sections, "partners")} fallback="PARTNERS" /><p className="mt-2 text-sm text-ink-muted">Only confirmed, published partners appear.</p></div><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/partners">View all partners →</Link></div>
          {partners.length === 0 ? <div className="mt-5"><EmptyState title="Partners will be published once confirmed" message="No partner is shown until its relationship and disclosure are approved." /></div> : <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{partners.slice(0, 6).map((partner) => <PartnerCard key={partner.id} partner={partner} />)}</ul>}
        </section>

        <section data-collaboration-section="areas">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><Heading section={sectionByType(sections, "areas")} fallback="COLLABORATION AREAS" /><p className="mt-2 text-sm text-ink-muted">Published areas and partner counts, derived from stored relationships.</p></div><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/areas">View all areas →</Link></div>
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{areas.map((area) => <li key={String(area.id)} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold"><Link className="hover:text-brand-deep" href={`/collaborations/areas/${area.slug}`}>{String(area.name)}</Link></h3>{area.description ? <p className="mt-2 text-sm text-ink-muted">{String(area.description)}</p> : null}<p className="mt-2 text-xs text-ink-muted">{areaCounts.get(String(area.slug)) ?? 0} published partner{(areaCounts.get(String(area.slug)) ?? 0) === 1 ? "" : "s"}</p></li>)}</ul>
        </section>

        <section data-collaboration-section="models">
          <Heading section={sectionByType(sections, "models")} fallback="COLLABORATION MODELS" />
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{models.map((model) => <li key={String(model.id)} className="rounded-lg border border-line bg-white p-4"><h3 className="font-semibold">{String(model.name)}</h3>{model.description ? <p className="mt-2 text-sm text-ink-muted">{String(model.description)}</p> : null}<p className="mt-2 text-xs text-ink-muted">{modelCounts.get(String(model.slug)) ?? 0} published collaboration{(modelCounts.get(String(model.slug)) ?? 0) === 1 ? "" : "s"}</p></li>)}</ul>
        </section>

        <section data-collaboration-section="projects">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><Heading section={sectionByType(sections, "projects")} fallback="COLLABORATION PROJECTS" /><p className="mt-2 text-sm text-ink-muted">Project status tabs use stored project state only.</p></div><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/projects">All projects →</Link></div>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Project status">
            {statusGroups.map((status) => <Link key={status} role="tab" aria-selected={false} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold capitalize hover:bg-muted" href={`/collaborations/projects?status=${status}`}>{status} ({projects.filter((project) => project.projectStatus === status).length})</Link>)}
          </div>
          {projects.length === 0 ? <div className="mt-5"><EmptyState title="Projects will be published once approved" message="No project is shown until its collaboration is public." /></div> : <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{projects.slice(0, 3).map((project) => <ProjectCard key={project.id} project={project} />)}</ul>}
        </section>

        <section data-collaboration-section="stories">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><Heading section={sectionByType(sections, "stories")} fallback="PARTNERSHIP STORIES" /><p className="mt-2 text-sm text-ink-muted">Case studies use only approved, stored facts.</p></div><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/case-studies">All case studies →</Link></div>
          {caseStudies.length === 0 ? <div className="mt-5"><EmptyState title="Case studies will be published once approved" message="No outcome or impact is claimed without a stored, reviewed record." /></div> : <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{caseStudies.slice(0, 3).map((study) => <CaseStudyCard key={study.id} study={study} />)}</ul>}
        </section>

        <section data-collaboration-section="ecosystem">
          <Heading section={sectionByType(sections, "ecosystem")} fallback="PARTNERSHIP ECOSYSTEM" />
          <div className="mt-5"><PartnershipEcosystem collaborations={collaborations} /></div>
        </section>

        <section data-collaboration-section="partner_with_us" className="rounded-lg border border-line bg-white p-6">
          <Heading section={sectionByType(sections, "partner_with_us")} fallback="PARTNER WITH INNOVASCI" />
          <p className="mt-3 max-w-measure text-sm leading-relaxed text-ink-muted">Tell us about your organization, scientific or technology area, and the collaboration you want to build. Applications are reviewed by the partnerships team.</p>
          {models.length > 0 ? <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{models.slice(0, 9).map((model) => <li key={String(model.id)} className="rounded-lg border border-line bg-muted p-4"><h3 className="font-semibold">{String(model.name)}</h3>{model.description ? <p className="mt-1 text-sm text-ink-muted">{String(model.description)}</p> : null}<Link className="mt-2 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/collaborations/partner-with-us?model=${model.slug}`}>Discuss this model →</Link></li>)}</ul> : null}
          <Link className="mt-5 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/collaborations/partner-with-us">Start a partnership conversation →</Link>
        </section>

        <section data-collaboration-section="contact" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-12 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">{textField(contactData, "heading") || "CONTACT"}</h2>
          {textField(contactData, "body") ? <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">{textField(contactData, "body")}</p> : null}
          <Link className="mt-5 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href={textField(contactData, "cta_href") || "/contact"}>{textField(contactData, "cta_label") || "Contact InnovaSci"} →</Link>
        </section>
      </div>
    </>
  );
}

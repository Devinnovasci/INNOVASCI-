import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CaseStudyCard, CollaborationCard, JsonProse, PartnerTimeline, ProjectCard, RelationshipLinks } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { getPartnerProfile } from "@/lib/collaborations";
import { buildPartnerJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPartnerProfile(slug);
  if (!profile) return { title: "Partner not found", robots: { index: false, follow: false } };
  const title = profile.partner.seoTitle || profile.partner.name;
  const description = profile.partner.seoDescription || profile.partner.shortDescription || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/collaborations/partners/${profile.partner.slug}` },
    openGraph: { title, description, url: `/collaborations/partners/${profile.partner.slug}`, type: "profile" },
    robots: profile.unlisted ? { index: false, follow: false } : undefined,
  };
}

export default async function PartnerProfilePage({ params }: { params: Params }) {
  const { slug } = await params;
  const profile = await getPartnerProfile(slug);
  if (!profile) notFound();
  const { partner, unlisted, collaborations, projects, caseStudies, timeline, publications, media, documents } = profile;

  return (
    <>
      <JsonLd data={buildPartnerJsonLd(partner)} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Partners", href: "/collaborations/partners" }, { label: partner.name }]} />
          {unlisted ? <p className="mt-6 inline-flex rounded-full border border-white/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide">Unlisted profile</p> : null}
          <div className="mt-6 flex flex-wrap items-start gap-6">
            {partner.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.logoUrl} alt={partner.logoAlt ?? `${partner.name} logo`} width={96} height={96} className="h-24 w-24 rounded-lg bg-white object-contain p-2" />
            ) : null}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{partner.partnerTypeName}</p>
              <h1 className="mt-2 text-4xl font-semibold">{partner.name}</h1>
              {partner.acronym ? <p className="mt-1 text-sm text-white/70">{partner.acronym}</p> : null}
              {partner.shortDescription ? <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">{partner.shortDescription}</p> : null}
            </div>
          </div>
          <dl className="mt-7 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {partner.country ? <div><dt className="text-white/60">Country</dt><dd className="font-semibold">{partner.country}</dd></div> : null}
            <div><dt className="text-white/60">Partner status</dt><dd className="font-semibold capitalize">{partner.partnerStatus.replaceAll("_", " ")}</dd></div>
            <div><dt className="text-white/60">Type</dt><dd className="font-semibold">{partner.partnerTypeName}</dd></div>
            {partner.website ? <div><dt className="text-white/60">Website</dt><dd className="font-semibold"><a className="underline underline-offset-4" href={partner.website} target="_blank" rel="noopener noreferrer">Visit website ↗<span className="sr-only"> (opens in a new tab)</span></a></dd></div> : null}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        {partner.longDescription ? <section><h2 className="text-2xl font-semibold">About {partner.name}</h2><div className="mt-4"><JsonProse value={partner.longDescription} /></div></section> : null}

        <section>
          <h2 className="text-2xl font-semibold">Collaborations</h2>
          {collaborations.length === 0 ? <div className="mt-4"><EmptyState title="No public collaboration yet" message="Published collaborations with this partner will appear here." /></div> : <ul className="mt-4 grid gap-5 md:grid-cols-2">{collaborations.map((collaboration) => <CollaborationCard key={collaboration.id} collaboration={collaboration} />)}</ul>}
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Related branches, platforms, research and pipelines</h2>
          <div className="mt-4"><RelationshipLinks collaborations={collaborations} /></div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Joint projects and publications</h2>
          {projects.length === 0 && publications.length === 0 ? <div className="mt-4"><EmptyState title="No public joint projects yet" message="Joint projects and publications appear only when published." /></div> : (
            <>
              {projects.length > 0 ? <ul className="mt-4 grid gap-5 md:grid-cols-2">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</ul> : null}
              {publications.length > 0 ? <ul className="mt-5 space-y-2">{publications.map((publication) => <li key={String(publication.id)} className="rounded-lg border border-line bg-white p-4 text-sm"><Link className="font-semibold text-brand-deep hover:text-brand-electric" href={`/research/iird/publications/${publication.slug}`}>{String(publication.title)}</Link>{publication.published_year ? <span className="ml-2 text-ink-muted">{String(publication.published_year)}</span> : null}</li>)}</ul> : null}
            </>
          )}
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Case studies</h2>
          {caseStudies.length === 0 ? <div className="mt-4"><EmptyState title="No public case study yet" message="Approved case studies will appear here." /></div> : <ul className="mt-4 grid gap-5 md:grid-cols-2">{caseStudies.map((study) => <CaseStudyCard key={study.id} study={study} />)}</ul>}
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Relationship timeline</h2>
          <div className="mt-4"><PartnerTimeline events={timeline} /></div>
        </section>

        {documents.length > 0 ? (
          <section>
            <h2 className="text-2xl font-semibold">Public documents</h2>
            <ul className="mt-4 space-y-2">{documents.map((document) => <li key={String(document.id)} className="rounded-lg border border-line bg-white p-4 text-sm"><a className="font-semibold text-brand-deep hover:text-brand-electric" href={`/api/collaborations/documents/${document.id}`}>{String(document.title)}</a><span className="ml-2 text-ink-muted">{String(document.document_type).replaceAll("_", " ")}</span></li>)}</ul>
          </section>
        ) : null}

        {media.length > 0 ? (
          <section>
            <h2 className="text-2xl font-semibold">Media & Insights</h2>
            <ul className="mt-4 space-y-2">{media.map((item) => <li key={String(item.id)} className="rounded-lg border border-line bg-white p-4 text-sm">{String(item.title)}</li>)}</ul>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-4 text-sm font-semibold text-brand-deep">
          <Link className="hover:text-brand-electric" href="/collaborations/partners">← All partners</Link>
          <Link className="hover:text-brand-electric" href="/collaborations/partner-with-us">Partner with InnovaSci →</Link>
        </div>
      </div>
    </>
  );
}

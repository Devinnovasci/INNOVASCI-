import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonProse, PartnerCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { getProject } from "@/lib/collaborations";
import { buildCollaborationPageJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProject(slug);
  if (!result) return { title: "Project not found", robots: { index: false, follow: false } };
  return {
    title: result.project.title,
    description: result.project.objective || undefined,
    alternates: { canonical: `/collaborations/projects/${slug}` },
  };
}

export default async function CollaborationProjectPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await getProject(slug);
  if (!result) notFound();
  const { project, partners, publications } = result;
  return (
    <>
      <JsonLd data={buildCollaborationPageJsonLd({ name: project.title, description: project.objective, route: `/collaborations/projects/${slug}`, parentName: "Projects", parentRoute: "/collaborations/projects" })} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Projects", href: "/collaborations/projects" }, { label: project.title }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{project.modelName} · {project.projectStatus.replaceAll("_", " ")}</p>
          <h1 className="mt-3 text-4xl font-semibold">{project.title}</h1>
          <p className="mt-2 text-sm text-white/70">With <Link className="underline underline-offset-4" href={`/collaborations/partners/${project.partnerSlug}`}>{project.partnerName}</Link></p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <section><h2 className="text-2xl font-semibold">Objective</h2>{project.objective ? <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">{project.objective}</p> : <p className="mt-3 text-sm text-ink-muted">Objective not recorded.</p>}</section>
        {project.outputs ? <section><h2 className="text-2xl font-semibold">Outputs</h2><div className="mt-3"><JsonProse value={project.outputs} /></div></section> : null}
        <section><h2 className="text-2xl font-semibold">Related records</h2><ul className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-brand-deep">
          {project.areaSlug ? <li><Link className="hover:text-brand-electric" href={`/collaborations/areas/${project.areaSlug}`}>{project.areaName} →</Link></li> : null}
          {project.branchRoute ? <li><Link className="hover:text-brand-electric" href={project.branchRoute}>{project.branchName} →</Link></li> : project.branchSlug ? <li><Link className="hover:text-brand-electric" href="/branches">{project.branchName} →</Link></li> : null}
          {project.platformSlug ? <li><Link className="hover:text-brand-electric" href={`/platforms/${project.platformSlug}`}>{project.platformName} →</Link></li> : null}
        </ul></section>
        <section><h2 className="text-2xl font-semibold">Project partners</h2>{partners.length === 0 ? <div className="mt-4"><EmptyState title="No additional project partners" message="Only published partners appear." /></div> : <ul className="mt-4 grid gap-5 md:grid-cols-2">{partners.map((partner) => <PartnerCard key={partner.id} partner={partner} />)}</ul>}</section>
        <section><h2 className="text-2xl font-semibold">Publications</h2>{publications.length === 0 ? <div className="mt-4"><EmptyState title="No linked publications" message="Published project publications appear here." /></div> : <ul className="mt-4 space-y-2">{publications.map((publication) => <li key={String(publication.id)} className="rounded-lg border border-line bg-white p-4 text-sm"><Link className="font-semibold text-brand-deep hover:text-brand-electric" href={`/research/iird/publications/${publication.slug}`}>{String(publication.title)}</Link>{publication.published_year ? <span className="ml-2 text-ink-muted">{String(publication.published_year)}</span> : null}</li>)}</ul>}</section>
        <Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/projects">← All collaboration projects</Link>
      </div>
    </>
  );
}

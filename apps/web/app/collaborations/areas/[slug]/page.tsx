import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PartnerCard, ProjectCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { getArea } from "@/lib/collaborations";
import { buildCollaborationPageJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { area } = await getArea(slug);
  if (!area) return { title: "Area not found", robots: { index: false, follow: false } };
  return {
    title: `${String(area.name)} Collaborations`,
    description: area.description ? String(area.description) : `Published partners and projects in ${String(area.name)}.`,
    alternates: { canonical: `/collaborations/areas/${slug}` },
  };
}

export default async function CollaborationAreaPage({ params }: { params: Params }) {
  const { slug } = await params;
  const { area, partners, projects } = await getArea(slug);
  if (!area) notFound();
  return (
    <>
      <JsonLd data={buildCollaborationPageJsonLd({ name: String(area.name), description: area.description ? String(area.description) : null, route: `/collaborations/areas/${slug}`, parentName: "Areas", parentRoute: "/collaborations/areas" })} />
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Areas", href: "/collaborations/areas" }, { label: String(area.name) }]} />
        <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATION AREA</p><h1 className="mt-3 text-4xl font-semibold text-ink">{String(area.name)}</h1>{area.description ? <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">{String(area.description)}</p> : null}</div>
        <section><h2 className="text-2xl font-semibold">Partners</h2>{partners.length === 0 ? <div className="mt-4"><EmptyState title="No public partners in this area yet" message="Only published partners appear." /></div> : <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{partners.map((partner) => <PartnerCard key={partner.id} partner={partner} />)}</ul>}</section>
        <section><h2 className="text-2xl font-semibold">Projects</h2>{projects.length === 0 ? <div className="mt-4"><EmptyState title="No public projects in this area yet" message="Only published projects appear." /></div> : <ul className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</ul>}</section>
        <Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/areas">← All collaboration areas</Link>
      </div>
    </>
  );
}

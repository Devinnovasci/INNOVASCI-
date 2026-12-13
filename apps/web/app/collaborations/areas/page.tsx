import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { getAreas } from "@/lib/collaborations";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Collaboration Areas",
  description: "Scientific and technology areas where InnovaSci collaborates.",
  alternates: { canonical: "/collaborations/areas" },
};

export default async function CollaborationAreasPage() {
  const areas = await getAreas();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Areas" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS & PARTNERSHIPS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Collaboration Areas</h1><p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Areas and partner counts are derived from published collaboration records only.</p></div>
      {areas.length === 0 ? <EmptyState title="Collaboration areas will be published" message="Approved areas appear here." /> : <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{areas.map((area) => <li key={String(area.id)} className="rounded-lg border border-line bg-white p-5"><h2 className="text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/collaborations/areas/${area.slug}`}>{String(area.name)}</Link></h2>{area.description ? <p className="mt-2 text-sm text-ink-muted">{String(area.description)}</p> : null}<p className="mt-3 text-xs text-ink-muted">{Number(area.partnerCount ?? 0)} published partner{Number(area.partnerCount ?? 0) === 1 ? "" : "s"}</p></li>)}</ul>}
    </div>
  );
}

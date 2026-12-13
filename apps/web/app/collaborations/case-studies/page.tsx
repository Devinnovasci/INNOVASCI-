import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CaseStudyCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { getCaseStudies } from "@/lib/collaborations";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Partnership Case Studies",
  description: "Approved InnovaSci collaboration case studies.",
  alternates: { canonical: "/collaborations/case-studies" },
};

export default async function CaseStudiesPage() {
  const studies = await getCaseStudies();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Case Studies" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS & PARTNERSHIPS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Partnership Case Studies</h1><p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Case studies are published only after confidentiality and factual review.</p></div>
      {studies.length === 0 ? <EmptyState title="Case studies will be published once approved" message="No outcome or impact is claimed without a reviewed record." /> : <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{studies.map((study) => <CaseStudyCard key={study.id} study={study} />)}</ul>}
    </div>
  );
}

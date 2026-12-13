import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DocumentList } from "@/components/investors";
import { getReports } from "@/lib/investors";

export const revalidate = 300;
export const metadata: Metadata = { title: "Reports & Presentations", description: "Published InnovaSci investor reports, presentations and corporate documents.", alternates: { canonical: "/investors/reports-presentations" } };

export default async function ReportsPage() {
  const { reports, corporateDocuments } = await getReports();
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: "Reports & Presentations" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">INVESTOR RELATIONS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Reports & Presentations</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">No report is implied. Only approved, scanned and published files appear.</p></div>
      <section><h2 className="text-2xl font-semibold text-ink">Reports & presentations</h2><DocumentList documents={reports} showTabs /></section>
      <section><h2 className="text-2xl font-semibold text-ink">Corporate & Investment Documents</h2><DocumentList documents={corporateDocuments} showTabs /></section>
    </div>
  );
}

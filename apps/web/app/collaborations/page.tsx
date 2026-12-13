import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = {
  title: "Collaborations & Partnerships",
  description: "InnovaSci AI Labs collaborations and partnerships.",
  alternates: { canonical: "/collaborations" },
};

export default function CollaborationsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS &amp; PARTNERSHIPS</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Collaborations &amp; Partnerships</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">
          This area will publish confirmed partner records from the Collaborations module.
        </p>
      </div>
      <EmptyState
        title="Collaborations will be published once confirmed"
        message="No partner is shown until its record is confirmed and published."
      />
    </div>
  );
}

import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CollaborationApplicationForm } from "@/components/collaboration-application-form";
import { getPartnerApplicationOptions } from "@/lib/collaborations";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Partner With InnovaSci",
  description: "Start a scientific, technology or commercial collaboration with InnovaSci AI Labs.",
  alternates: { canonical: "/collaborations/partner-with-us" },
};

export default async function PartnerWithUsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const options = await getPartnerApplicationOptions();
  const modelSlug = typeof params.model === "string" ? params.model : "";
  const defaultModelId = options.models.find((row) => String(row.slug) === modelSlug)?.id;
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Partner With Us" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS & PARTNERSHIPS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Partner With InnovaSci</h1><p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Tell us about your organization and the collaboration you want to build. The partnerships team reviews every application; submitting an application does not create a public partner record.</p></div>
      <CollaborationApplicationForm types={options.types.map((row) => ({ id: String(row.id), name: String(row.name) }))} models={options.models.map((row) => ({ id: String(row.id), name: String(row.name) }))} defaultModelId={defaultModelId ? String(defaultModelId) : undefined} platforms={options.platforms.map((row) => ({ id: String(row.id), name: String(row.name) }))} branches={options.branches.map((row) => ({ id: String(row.id), name: String(row.name) }))} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
      <p className="text-xs leading-relaxed text-ink-muted">We process applications only for partnership review and contact. Do not submit confidential material through this form; supporting files are scanned before storage.</p>
    </div>
  );
}

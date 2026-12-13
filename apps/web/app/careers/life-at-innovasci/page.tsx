import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LifeGallery } from "@/components/careers";
import { getCareersLanding } from "@/lib/careers";

export const revalidate = 300;
export const metadata: Metadata = { title: "Life at InnovaSci", description: "Research, AI, technology and laboratory life at InnovaSci AI Labs.", alternates: { canonical: "/careers/life-at-innovasci" } };

export default async function LifePage() {
  const { life } = await getCareersLanding();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Life at InnovaSci" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Life at InnovaSci</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Approved glimpses of research, AI and technology, laboratory and team life.</p></div>
      <LifeGallery items={life} />
    </div>
  );
}

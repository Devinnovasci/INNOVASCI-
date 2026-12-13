import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { TalentForm } from "@/components/careers";
import { getCareersLanding } from "@/lib/careers";

export const metadata: Metadata = { title: "Talent Community", description: "Join the private InnovaSci Talent Community. This is not an application to a specific job.", alternates: { canonical: "/careers/talent-community" }, robots: { index: false, follow: false } };

export default async function TalentCommunityPage() {
  const { areas } = await getCareersLanding();
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Talent Community" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Join the Talent Community</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Tell us what you want to build. This is not an application to a specific job. Your profile is visible only to authorized InnovaSci reviewers and is never public.</p></div>
      <TalentForm areas={areas} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
    </div>
  );
}

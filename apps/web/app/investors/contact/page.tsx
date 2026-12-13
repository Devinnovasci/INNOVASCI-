import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { AlertSubscribeForm, InvestorContactForm } from "@/components/investors";

export const metadata: Metadata = { title: "Investor Contact", description: "Contact InnovaSci Investor Relations.", alternates: { canonical: "/investors/contact" } };

export default function InvestorContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: "Contact" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">INVESTOR RELATIONS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Investor Contact</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Send an investor inquiry or subscribe to approved investor announcements.</p></div>
      <section><h2 className="text-2xl font-semibold text-ink">Investor inquiry</h2><InvestorContactForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></section>
      <section><h2 className="text-2xl font-semibold text-ink">Email alerts</h2><AlertSubscribeForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></section>
    </div>
  );
}

import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact InnovaSci AI Labs.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CONTACT</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Contact InnovaSci</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">
          Contact details and routing are published only from confirmed records.
        </p>
      </div>
      <EmptyState
        title="Contact details will be published once confirmed"
        message="No address, phone number or email is shown until it is officially confirmed."
      />
    </div>
  );
}

import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataRoomGate } from "@/components/investors";

export const metadata: Metadata = { title: "Secure Investor Data Room", description: "Request authenticated access to the InnovaSci Investor Data Room.", robots: { index: false, follow: false }, alternates: { canonical: "/investors/data-room" } };

export default function DataRoomPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: "Data Room" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CONFIDENTIAL</p><h1 className="mt-3 text-4xl font-semibold text-ink">Secure Investor Data Room</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Access is never a hidden URL. Request access, authenticate, receive approval, confirm the NDA where required, then use a scoped, time-limited session.</p></div>
      <DataRoomGate turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
    </div>
  );
}

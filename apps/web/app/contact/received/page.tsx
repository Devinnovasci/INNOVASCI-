import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Inquiry Received", robots: { index: false, follow: false } };

export default async function ContactReceivedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const reference = typeof params.reference === "string" ? params.reference : null;
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CONTACT</p>
      <h1 className="text-3xl font-semibold text-ink">Inquiry received</h1>
      <p className="text-sm text-ink-muted">The relevant InnovaSci team reviews every inquiry.</p>
      {reference ? <p className="rounded-md border border-line bg-white p-4 text-sm">Your reference: <strong className="font-mono">{reference}</strong>. Keep it for your records.</p> : null}
      <div className="flex flex-wrap gap-3"><Link className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/contact">Send another inquiry →</Link><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/">← Home</Link></div>
    </div>
  );
}

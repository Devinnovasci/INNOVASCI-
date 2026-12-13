import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Investor Portal", robots: { index: false, follow: false } };

export default function InvestorPortalPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">POST-MVP</p>
      <h1 className="text-3xl font-semibold text-ink">Investor Portal</h1>
      <p className="text-sm text-ink-muted">The authenticated investor dashboard is reserved for a later phase. The data-room grant foundation is already in place.</p>
      <Link className="inline-flex rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/investors">← Investor Relations</Link>
    </div>
  );
}

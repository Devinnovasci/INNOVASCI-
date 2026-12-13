import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Application Received", robots: { index: false, follow: false } };

export default function ApplicationConfirmationPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p>
      <h1 className="text-3xl font-semibold text-ink">Application received</h1>
      <p className="text-sm text-ink-muted">The reference shown on the application form is your application reference. Keep it for your records. InnovaSci reviews applications against the published role and assessment process.</p>
      <div className="flex flex-wrap gap-3"><Link className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/careers/jobs">View open positions →</Link><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/careers">← Careers</Link></div>
    </div>
  );
}

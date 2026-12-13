import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Data Room Sign In", robots: { index: false, follow: false } };

export default function DataRoomCallbackPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CONFIDENTIAL</p>
      <h1 className="text-3xl font-semibold text-ink">Sign-in link received</h1>
      <p className="text-sm text-ink-muted">Return to the data room. Your session is checked against your approved request, tier, expiry and NDA status.</p>
      <Link className="inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/investors/data-room">Continue to data room →</Link>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBranchesPage } from "@/lib/branches";

export const metadata: Metadata = { title: "InnovaSci Open University", robots: { index: false, follow: false } };

export default async function OpenUniversityPage() {
  const { branches } = await getBranchesPage();
  const branch = branches.find((item) => item.shortName === "ISOU");
  if (!branch) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">INDEPENDENT PLATFORM</p>
      <h1 className="text-4xl font-semibold text-ink">{branch.name}</h1>
      <p className="text-sm text-ink-muted">{branch.launchStatus === "live" ? "This is an independent InnovaSci platform." : `${branch.name} is an independent platform. It is launching soon.`}</p>
      {branch.launchStatus === "live" && branch.externalUrl ? <a className="inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href={branch.externalUrl} target="_blank" rel="noopener noreferrer">Open {branch.name} ↗<span className="sr-only"> (opens in a new tab)</span></a> : null}
      <div><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/branches">← All branches</Link></div>
    </div>
  );
}

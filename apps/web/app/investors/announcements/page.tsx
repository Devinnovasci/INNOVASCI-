import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { AnnouncementCard } from "@/components/investors";
import { getAnnouncements } from "@/lib/investors";

export const revalidate = 300;
export const metadata: Metadata = { title: "Investor Announcements", description: "Published InnovaSci investor announcements.", alternates: { canonical: "/investors/announcements" } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function value(params: Record<string, string | string[] | undefined>, key: string) { const raw = params[key]; return typeof raw === "string" ? raw : ""; }

export default async function InvestorAnnouncementsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = value(params, "category");
  const year = value(params, "year");
  const page = Math.max(1, Number(value(params, "page")) || 1);
  const result = await getAnnouncements({ category, year, page });
  const build = (nextPage: number) => { const query = new URLSearchParams(); if (category) query.set("category", category); if (year) query.set("year", year); if (nextPage > 1) query.set("page", String(nextPage)); return `/investors/announcements${query.size ? `?${query}` : ""}`; };
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: "Announcements" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">INVESTOR RELATIONS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Investor Announcements</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Only approved, published announcements appear.</p></div>
      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-5" aria-label="Filter announcements">
        <label className="text-sm font-medium">Category<select name="category" defaultValue={category} className="mt-1 block rounded-md border border-line bg-white px-3 py-2"><option value="">All categories</option>{result.categories.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium">Year<select name="year" defaultValue={year} className="mt-1 block rounded-md border border-line bg-white px-3 py-2"><option value="">All years</option>{result.years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Apply</button>
        <Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/investors/announcements">Reset</Link>
        <p role="status" className="ml-auto text-sm text-ink-muted">{result.total} announcement{result.total === 1 ? "" : "s"}</p>
      </form>
      {result.items.length === 0 ? <EmptyState title="No announcements match these filters" message="Published announcements appear here after approval." /> : <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{result.items.map((item) => <AnnouncementCard key={item.id} item={item} />)}</ul>}
      {result.pages > 1 ? <nav aria-label="Announcement pages" className="flex items-center justify-between gap-3"><Link aria-disabled={result.page <= 1} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={build(result.page - 1)}>← Previous</Link><p className="text-sm text-ink-muted">Page {result.page} of {result.pages}</p><Link aria-disabled={result.page >= result.pages} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page >= result.pages ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={build(result.page + 1)}>Next →</Link></nav> : null}
    </div>
  );
}

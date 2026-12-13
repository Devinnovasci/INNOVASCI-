import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JobList } from "@/components/careers";
import { searchJobs } from "@/lib/careers";

export const revalidate = 300;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function value(params: Record<string, string | string[] | undefined>, key: string) { const raw = params[key]; return typeof raw === "string" ? raw : ""; }

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const filtered = Object.keys(params).some((key) => key !== "page" && params[key]);
  return { title: "Open Positions", description: "Search published InnovaSci jobs by department, area, location, employment, experience, work mode, branch and platform.", alternates: { canonical: "/careers/jobs" }, robots: filtered ? { index: false, follow: true } : undefined };
}

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = { q: value(params, "q"), department: value(params, "department"), area: value(params, "area"), location: value(params, "location"), employment: value(params, "employment"), experience: value(params, "experience"), mode: value(params, "mode"), branch: value(params, "branch"), platform: value(params, "platform"), listing: value(params, "listing"), page: Math.max(1, Number(value(params, "page")) || 1) };
  const result = await searchJobs(filters);
  const build = (page: number) => { const query = new URLSearchParams(); for (const [key, item] of Object.entries(filters)) if (key !== "page" && item) query.set(key, String(item)); if (page > 1) query.set("page", String(page)); return `/careers/jobs${query.size ? `?${query}` : ""}`; };
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Open Positions" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Open Positions</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Every listing is published and genuinely open. Filters are built from values present in open jobs.</p></div>
      <form method="get" className="grid gap-3 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-4" aria-label="Filter jobs">
        <label className="text-sm font-medium">Search<input name="q" defaultValue={filters.q} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Department<select name="department" defaultValue={filters.department} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All departments</option>{result.options.departments.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="text-sm font-medium">Career area<select name="area" defaultValue={filters.area} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All areas</option>{result.options.areas.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label className="text-sm font-medium">Location<select name="location" defaultValue={filters.location} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All locations</option>{result.options.locations.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="text-sm font-medium">Employment<select name="employment" defaultValue={filters.employment} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option>{result.options.employment.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium">Experience<select name="experience" defaultValue={filters.experience} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option>{result.options.experience.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium">Work mode<select name="mode" defaultValue={filters.mode} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option>{result.options.modes.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium">Branch<select name="branch" defaultValue={filters.branch} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option>{result.options.branches.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label className="text-sm font-medium">Platform<select name="platform" defaultValue={filters.platform} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option>{result.options.platforms.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label className="text-sm font-medium">Listing kind<select name="listing" defaultValue={filters.listing} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All</option><option value="job">Job</option><option value="research_opportunity">Research opportunity</option><option value="internship">Internship</option><option value="fellowship">Fellowship</option></select></label>
        <div className="flex items-end gap-2 md:col-span-2 xl:col-span-4"><button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Apply filters</button><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/careers/jobs">Reset</Link><p role="status" className="ml-auto text-sm text-ink-muted">{result.total} open position{result.total === 1 ? "" : "s"}</p></div>
      </form>
      <JobList jobs={result.jobs} />
      {result.pages > 1 ? <nav aria-label="Job pages" className="flex flex-wrap items-center justify-between gap-3"><Link aria-disabled={result.page <= 1} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={build(result.page - 1)}>← Previous</Link><p className="text-sm text-ink-muted">Page {result.page} of {result.pages}</p><Link aria-disabled={result.page >= result.pages} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page >= result.pages ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={build(result.page + 1)}>Next →</Link></nav> : null}
    </div>
  );
}

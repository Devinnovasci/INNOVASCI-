import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PartnerCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { getPartnerDirectory } from "@/lib/collaborations";

export const revalidate = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function value(params: Record<string, string | string[] | undefined>, key: string): string {
  const raw = params[key];
  return typeof raw === "string" ? raw : "";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const filtered = Object.keys(params).some((key) => key !== "page" && params[key]);
  return {
    title: "Partners",
    description: "Confirmed InnovaSci partners, filtered by type, area, model, branch, platform and start year.",
    alternates: { canonical: "/collaborations/partners" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function PartnersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = {
    q: value(params, "q"),
    type: value(params, "type"),
    area: value(params, "area"),
    model: value(params, "model"),
    branch: value(params, "branch"),
    platform: value(params, "platform"),
    status: value(params, "status"),
    year: value(params, "year"),
    page: Math.max(1, Number(value(params, "page")) || 1),
  };
  const result = await getPartnerDirectory(filters);
  const buildPage = (page: number) => {
    const query = new URLSearchParams();
    for (const [key, item] of Object.entries(filters)) {
      if (key !== "page" && item) query.set(key, String(item));
    }
    if (page > 1) query.set("page", String(page));
    return `/collaborations/partners${query.size ? `?${query.toString()}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Partners" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS & PARTNERSHIPS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Partners</h1><p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Every partner on this page is confirmed and published. Unlisted records never appear here.</p></div>
      <form method="get" className="grid gap-3 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-4" aria-label="Filter partners">
        <label className="text-sm font-medium">Search<input name="q" defaultValue={filters.q} className="mt-1 w-full rounded-md border border-line px-3 py-2" /></label>
        <label className="text-sm font-medium">Partner type<select name="type" defaultValue={filters.type} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All types</option>{result.options.types.map((type) => <option key={String(type.id)} value={String(type.slug)}>{String(type.name)}</option>)}</select></label>
        <label className="text-sm font-medium">Area<select name="area" defaultValue={filters.area} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All areas</option>{result.options.areas.map((area) => <option key={String(area.id)} value={String(area.slug)}>{String(area.name)}</option>)}</select></label>
        <label className="text-sm font-medium">Model<select name="model" defaultValue={filters.model} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All models</option>{result.options.models.map((model) => <option key={String(model.id)} value={String(model.slug)}>{String(model.name)}</option>)}</select></label>
        <label className="text-sm font-medium">Branch<select name="branch" defaultValue={filters.branch} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All branches</option>{result.options.branches.map((branch) => <option key={String(branch.id)} value={String(branch.slug)}>{String(branch.name)}</option>)}</select></label>
        <label className="text-sm font-medium">Platform<select name="platform" defaultValue={filters.platform} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All platforms</option>{result.options.platforms.map((platform) => <option key={String(platform.id)} value={String(platform.slug)}>{String(platform.name)}</option>)}</select></label>
        <label className="text-sm font-medium">Status<select name="status" defaultValue={filters.status} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All statuses</option>{result.options.statuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium">Start year<select name="year" defaultValue={filters.year} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2"><option value="">All years</option>{result.options.years.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        <div className="flex items-end gap-2 xl:col-span-4"><button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Apply filters</button><Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold hover:bg-muted" href="/collaborations/partners">Reset</Link><p className="ml-auto text-sm text-ink-muted" role="status">{result.total} partner{result.total === 1 ? "" : "s"}</p></div>
      </form>
      {result.partners.length === 0 ? <EmptyState title="No partners match these filters" message="Try a different filter. Unlisted partners are not included." /> : <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{result.partners.map((partner) => <PartnerCard key={partner.id} partner={partner} />)}</ul>}
      {result.pages > 1 ? (
        <nav aria-label="Partner pages" className="flex flex-wrap items-center justify-between gap-3">
          <Link aria-disabled={result.page <= 1} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={buildPage(result.page - 1)}>← Previous</Link>
          <p className="text-sm text-ink-muted">Page {result.page} of {result.pages}</p>
          <Link aria-disabled={result.page >= result.pages} className={`rounded-md border border-line px-4 py-2 text-sm font-semibold ${result.page >= result.pages ? "pointer-events-none opacity-50" : "hover:bg-muted"}`} href={buildPage(result.page + 1)}>Next →</Link>
        </nav>
      ) : null}
    </div>
  );
}

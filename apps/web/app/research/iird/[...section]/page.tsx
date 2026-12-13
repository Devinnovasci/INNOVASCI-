import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchPageFrame, BranchSidebar, DetailFacts, EntityList } from "@/components/branch-site";
import { getBranchPageData, getIirdArea, getIirdAreas, getIirdRows, type IirdView } from "@/lib/branch-sites";

export const revalidate = 300;

const BRANCH_SLUG = "innova-sci-institute-of-research-development";
const BASE = "/research/iird";

const LIST_VIEWS: Record<string, IirdView> = {
  departments: "departments",
  laboratories: "laboratories",
  programs: "programs",
  projects: "projects",
  researchers: "researchers",
  publications: "publications",
  resources: "resources",
  technology: "technology",
  ip: "ip",
  partnerships: "partnerships",
};

const TITLES: Record<string, string> = {
  departments: "Departments",
  laboratories: "Laboratories",
  programs: "Research Programs",
  projects: "Research Projects",
  researchers: "Researchers",
  publications: "Publications",
  resources: "Scientific Resources",
  technology: "Technology & Innovation",
  ip: "Intellectual Property",
  partnerships: "Partnerships",
  teams: "Teams",
  leadership: "Scientific Leadership",
  facilities: "Shared Research Facilities",
  portfolio: "Research Portfolio",
  explore: "Research Explorer",
  lifecycle: "Research Lifecycle",
};

type Params = { section: string[] };

function routeFrom(section: string[]): string {
  return `${BASE}/${section.join("/")}`;
}

function summaryFor(row: Record<string, unknown>): string | null {
  const candidate = row.summary ?? row.overview ?? row.abstract ?? row.description ?? row.bio;
  return typeof candidate === "string" ? candidate : null;
}

function metaFor(kind: IirdView, row: Record<string, unknown>): string | null {
  if (kind === "departments") return row.acronym ? String(row.acronym) : null;
  if (kind === "laboratories") return row.department_name ? String(row.department_name) : null;
  if (kind === "programs") return row.department_name ? String(row.department_name) : null;
  if (kind === "projects") {
    return [row.department_name, row.state].filter(Boolean).map(String).join(" · ") || null;
  }
  if (kind === "researchers") {
    return [row.role_title, row.department_name].filter(Boolean).map(String).join(" · ") || null;
  }
  if (kind === "publications") {
    return [row.publication_type, row.published_year].filter(Boolean).map(String).join(" · ") || null;
  }
  if (kind === "technology") return row.technology_type ? String(row.technology_type) : null;
  if (kind === "ip") return row.ip_type ? String(row.ip_type) : null;
  if (kind === "partnerships") return row.partner_type ? String(row.partner_type) : null;
  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const route = routeFrom(section);
  const { page, seo } = await getBranchPageData(BRANCH_SLUG, route);
  const title = seo?.title?.trim() || page?.title || TITLES[section[0] ?? ""] || section.at(-1)?.replace(/-/g, " ") || "IIR&D";
  return {
    title,
    description: seo?.description?.trim() || undefined,
    alternates: { canonical: seo?.canonical_path || route },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function IirdSectionPage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const route = routeFrom(section);
  const [first, second] = section;

  if (first === "areas" && second) {
    const area = await getIirdArea(second);
    if (!area) notFound();
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(area.name) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Research areas are published only from approved RMS records." />}
      >
        <DetailFacts facts={[{ label: "Department", value: area.department_name ? String(area.department_name) : null }]} />
        {area.description ? <p className="max-w-measure text-base leading-relaxed text-ink-muted">{String(area.description)}</p> : null}
      </BranchPageFrame>
    );
  }

  if (first && second && LIST_VIEWS[first]) {
    const kind = LIST_VIEWS[first];
    const rows = await getIirdRows(kind, second);
    const row = rows[0];
    if (!row) notFound();
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();

    const areas = first === "departments" ? await getIirdAreas(second) : [];
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(row.name ?? row.title ?? TITLES[first]) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Published research records only. Unconfirmed projects and personal data are not shown." />}
      >
        <DetailFacts
          facts={[
            { label: "Department", value: row.department_name ? String(row.department_name) : null },
            { label: "Role", value: row.role_title ? String(row.role_title) : null },
            { label: "Program", value: row.program_name ? String(row.program_name) : null },
            { label: "State", value: row.state ? String(row.state) : null },
            { label: "Published", value: row.published_year ? String(row.published_year) : null },
            { label: "DOI", value: row.doi ? String(row.doi) : null },
            { label: "Type", value: row.technology_type ?? row.ip_type ?? row.partner_type ?? null },
          ]}
        />
        {summaryFor(row) ? (
          <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{summaryFor(row)}</p>
        ) : null}
        {Array.isArray(row.capabilities) && row.capabilities.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {row.capabilities.map((capability: unknown) => (
              <li key={String(capability)} className="rounded-full bg-muted px-3 py-1 text-sm text-ink-muted">
                {String(capability)}
              </li>
            ))}
          </ul>
        ) : null}
        {Array.isArray(row.research_areas) && row.research_areas.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-2xl font-semibold text-ink">Research areas</h2>
            <ul className="flex flex-wrap gap-2">
              {row.research_areas.map((area: unknown) => (
                <li key={String(area)} className="rounded-full bg-muted px-3 py-1 text-sm text-ink-muted">
                  {String(area)}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {areas.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-2xl font-semibold text-ink">Research areas</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {areas.map((area) => (
                <li key={String(area.id)} className="rounded-lg border border-line bg-white p-4">
                  <p className="font-semibold text-ink">{String(area.name)}</p>
                  {area.description ? <p className="mt-1 text-sm text-ink-muted">{String(area.description)}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <Link href={`${BASE}/${first}`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to {TITLES[first]}
        </Link>
      </BranchPageFrame>
    );
  }

  if (first && LIST_VIEWS[first]) {
    const kind = LIST_VIEWS[first];
    const rows = await getIirdRows(kind);
    const { site, page, sections, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site || !page) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={page}
        sections={sections}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Published research records only. Draft records stay in the research management system." />}
      >
        <EntityList
          items={rows.map((row) => ({
            id: String(row.id),
            href: `${BASE}/${first}/${String(row.slug)}`,
            title: String(row.name ?? row.title),
            meta: metaFor(kind, row),
            summary: summaryFor(row),
          }))}
          emptyTitle={`${TITLES[first]} will be published when confirmed`}
          emptyMessage="Records appear here only after they are published and, for people, after public consent."
        />
      </BranchPageFrame>
    );
  }

  const { site, page, sections, nav } = await getBranchPageData(BRANCH_SLUG, route);
  if (!site || !page) notFound();

  let body: React.ReactNode = null;
  if (first === "facilities") {
    const rows = await getIirdRows("laboratories");
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/laboratories/${String(row.slug)}`,
          title: String(row.name),
          meta: row.department_name ? String(row.department_name) : null,
          summary: summaryFor(row),
        }))}
        emptyTitle="Facilities will be published when confirmed"
        emptyMessage="Laboratory and facility records appear only after publication."
      />
    );
  } else if (first === "portfolio") {
    const rows = await getIirdRows("projects");
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/projects/${String(row.slug)}`,
          title: String(row.name),
          meta: row.state ? String(row.state) : null,
          summary: summaryFor(row),
        }))}
        emptyTitle="Portfolio records will be published when confirmed"
        emptyMessage="Projects appear only after publication."
      />
    );
  } else if (first === "leadership") {
    const rows = await getIirdRows("researchers");
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/researchers/${String(row.slug)}`,
          title: String(row.name),
          meta: row.role_title ? String(row.role_title) : null,
          summary: summaryFor(row),
        }))}
        emptyTitle="Leadership will be published when confirmed"
        emptyMessage="Researcher records appear only with public consent."
      />
    );
  } else if (first === "explore") {
    body = (
      <div className="rounded-lg border border-line bg-muted p-6 text-sm text-ink-muted">
        <p className="font-semibold text-ink">Research explorer</p>
        <p className="mt-2">
          Browse <Link href={`${BASE}/departments`} className="font-semibold text-brand-deep hover:text-brand-electric">departments</Link>,{" "}
          <Link href={`${BASE}/projects`} className="font-semibold text-brand-deep hover:text-brand-electric">projects</Link> and{" "}
          <Link href={`${BASE}/publications`} className="font-semibold text-brand-deep hover:text-brand-electric">publications</Link>.
        </p>
      </div>
    );
  }

  return (
    <BranchPageFrame
      site={site}
      page={page}
      sections={sections}
      nav={nav}
      currentRoute={route}
      aside={<BranchSidebar site={site} />}
    >
      {body}
    </BranchPageFrame>
  );
}

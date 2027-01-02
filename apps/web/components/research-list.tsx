import Link from "next/link";
import type {
  ResearchDepartment,
  ResearchIp,
  ResearchLaboratory,
  ResearchPartnership,
  ResearchProgram,
  ResearchProject,
  ResearchResource,
  ResearchTechnology,
  Researcher,
} from "@innovasci/db";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import {
  DepartmentCard,
  LaboratoryCard,
  PublicationItem,
  ResearchImpactGrid,
  ResearchIpCard,
  ResearchPartnershipCard,
  ResearchProgramCard,
  ResearchProjectCard,
  ResearchResourceItem,
  ResearchTechnologyCard,
  ResearcherCard,
} from "@/components/research-cards";
import {
  IP_TYPE_LABELS,
  PARTNER_TYPE_LABELS,
  PUBLICATION_TYPE_LABELS,
  RESEARCHER_KIND_LABELS,
  RESEARCH_PROJECT_STATE_LABELS,
  RESOURCE_ACCESS_LABELS,
  RESOURCE_TYPE_LABELS,
  TECHNOLOGY_TYPE_LABELS,
} from "@/lib/research-labels";
import {
  getResearchLanding,
  getResearchList,
  getResearchPublicationSearch,
  getResearchPublications,
  RESEARCH_SECTION_LABELS,
  type ResearchListSection,
  type ResearchPublicationFilters,
} from "@/lib/research";
import { buildResearchPublicationsJsonLd } from "@/lib/seo";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}
function unique(values: Array<string | null | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
}
function withParam(basePath: string, params: SearchParams, key: string, value: string): string {
  const query = new URLSearchParams();
  for (const [param, raw] of Object.entries(params)) {
    const current = first(raw);
    if (current && param !== key) query.set(param, current);
  }
  if (value) query.set(key, value);
  const suffix = query.toString();
  return suffix ? `${basePath}?${suffix}` : basePath;
}
function FilterChips({ basePath, params, name, label, options, labels }: { basePath: string; params: SearchParams; name: string; label: string; options: string[]; labels?: Record<string, string> }) {
  if (options.length === 0) return null;
  const current = first(params[name]);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label={label}>
        <li><Link href={withParam(basePath, params, name, "")} aria-current={current ? undefined : "page"} className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-medium ${current ? "border-line bg-white text-ink-muted hover:border-brand-deep" : "border-brand-deep bg-brand-navy text-white"}`}>All</Link></li>
        {options.map((option) => (
          <li key={option}>
            <Link href={withParam(basePath, params, name, option)} aria-current={current === option ? "page" : undefined} className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-medium ${current === option ? "border-brand-deep bg-brand-navy text-white" : "border-line bg-white text-ink-muted hover:border-brand-deep hover:text-brand-deep"}`}>
              {labels?.[option] ?? option}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
function PageHeader({ section, count }: { section: ResearchListSection; count: number }) {
  const title = RESEARCH_SECTION_LABELS[section];
  return (
    <section className="bg-brand-navy text-white">
      <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8">
        <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Research", href: "/research" }, { label: title }]} />
        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-brand-cyan">RESEARCH</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/75">{count} published {count === 1 ? "record" : "records"} from the InnovaSci Institute of Research &amp; Development.</p>
      </div>
    </section>
  );
}
function Empty({ title }: { title: string }) {
  return <EmptyState title={title} message="Records appear here once published in the Research Management System." />;
}
function renderList(section: Exclude<ResearchListSection, "publications" | "impact" | "opportunities">, rows: unknown[]): React.ReactNode {
  switch (section) {
    case "departments": {
      const items = rows as ResearchDepartment[];
      return items.length === 0 ? <Empty title="No published departments" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><DepartmentCard department={row} /></li>)}</ul>;
    }
    case "laboratories": {
      const items = rows as ResearchLaboratory[];
      if (items.length === 0) return <Empty title="No published laboratories" />;
      const groups = new Map<string, ResearchLaboratory[]>();
      for (const row of items) groups.set(row.domain_group ?? "Laboratories", [...(groups.get(row.domain_group ?? "Laboratories") ?? []), row]);
      return <div className="space-y-8">{[...groups.entries()].map(([group, labs]) => <section key={group}><h2 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">{group}</h2><ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{labs.map((lab) => <li key={lab.id}><LaboratoryCard laboratory={lab} /></li>)}</ul></section>)}</div>;
    }
    case "programs": {
      const items = rows as ResearchProgram[];
      return items.length === 0 ? <Empty title="No published research programs" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearchProgramCard program={row} /></li>)}</ul>;
    }
    case "projects": {
      const items = rows as ResearchProject[];
      return items.length === 0 ? <Empty title="No published research projects" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearchProjectCard project={row} /></li>)}</ul>;
    }
    case "researchers": {
      const items = rows as Researcher[];
      return items.length === 0 ? <Empty title="No published researchers" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearcherCard researcher={row} /></li>)}</ul>;
    }
    case "resources": {
      const items = rows as ResearchResource[];
      return items.length === 0 ? <Empty title="No published scientific resources" /> : <ul className="grid gap-4 md:grid-cols-2">{items.map((row) => <li key={row.id}><ResearchResourceItem resource={row} /></li>)}</ul>;
    }
    case "technologies": {
      const items = rows as ResearchTechnology[];
      return items.length === 0 ? <Empty title="No published technologies" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearchTechnologyCard technology={row} /></li>)}</ul>;
    }
    case "ip": {
      const items = rows as ResearchIp[];
      return items.length === 0 ? <Empty title="No published intellectual property" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearchIpCard item={row} /></li>)}</ul>;
    }
    case "partnerships": {
      const items = rows as ResearchPartnership[];
      return items.length === 0 ? <Empty title="No published partnerships" /> : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.map((row) => <li key={row.id}><ResearchPartnershipCard partnership={row} /></li>)}</ul>;
    }
  }
}

type FilterDef = { name: string; label: string; options: string[]; labels?: Record<string, string> };
function filtersFor(section: Exclude<ResearchListSection, "publications" | "impact" | "opportunities">, rows: unknown[]): FilterDef[] {
  const records = rows as Array<Record<string, unknown>>;
  const strings = (key: string) => unique(records.map((row) => (typeof row[key] === "string" ? (row[key] as string) : null)));
  const departmentLabels = Object.fromEntries(records.map((row) => [String(row.department_slug ?? ""), String(row.department_name ?? "")]));
  switch (section) {
    case "laboratories":
      return [
        { name: "domain_group", label: "Domain", options: strings("domain_group") },
        { name: "department_slug", label: "Department", options: strings("department_slug"), labels: departmentLabels },
      ];
    case "programs":
      return [{ name: "department_slug", label: "Department", options: strings("department_slug"), labels: departmentLabels }];
    case "projects":
      return [
        { name: "state", label: "State", options: strings("state"), labels: RESEARCH_PROJECT_STATE_LABELS },
        { name: "department_slug", label: "Department", options: strings("department_slug"), labels: departmentLabels },
      ];
    case "researchers":
      return [
        { name: "department_slug", label: "Department", options: strings("department_slug"), labels: departmentLabels },
        { name: "researcher_kind", label: "Researcher type", options: strings("researcher_kind"), labels: RESEARCHER_KIND_LABELS },
      ];
    case "resources":
      return [
        { name: "resource_type", label: "Resource type", options: strings("resource_type"), labels: RESOURCE_TYPE_LABELS },
        { name: "access_level", label: "Access", options: strings("access_level"), labels: RESOURCE_ACCESS_LABELS },
      ];
    case "technologies":
      return [
        { name: "technology_type", label: "Technology type", options: strings("technology_type"), labels: TECHNOLOGY_TYPE_LABELS },
        { name: "department_name", label: "Department", options: strings("department_name") },
      ];
    case "ip":
      return [
        { name: "ip_type", label: "IP type", options: strings("ip_type"), labels: IP_TYPE_LABELS },
        { name: "department_name", label: "Department", options: strings("department_name") },
      ];
    case "partnerships":
      return [
        { name: "partner_type", label: "Partner type", options: strings("partner_type"), labels: PARTNER_TYPE_LABELS },
        { name: "country", label: "Country", options: strings("country") },
      ];
    default:
      return [];
  }
}
function filterRows(rows: unknown[], defs: FilterDef[], params: SearchParams): unknown[] {
  const records = rows as Array<Record<string, unknown>>;
  return records.filter((row) =>
    defs.every((def) => {
      const value = first(params[def.name]);
      return !value || String(row[def.name] ?? "") === value;
    }),
  );
}

function PublicationSearch({ params }: { params: SearchParams }) {
  const filters: ResearchPublicationFilters = {
    q: first(params.q), department: first(params.department), laboratory: first(params.laboratory),
    area: first(params.area), year: first(params.year), type: first(params.type), author: first(params.author),
  };
  return <PublicationSearchBody filters={filters} params={params} />;
}
async function PublicationSearchBody({ filters, params }: { filters: ResearchPublicationFilters; params: SearchParams }) {
  const [all, results] = await Promise.all([getResearchPublications(), getResearchPublicationSearch(filters)]);
  const departmentLabels = Object.fromEntries(all.map((row) => [row.department_slug ?? "", row.department_name ?? ""]));
  const laboratoryLabels = Object.fromEntries(all.map((row) => [row.laboratory_slug ?? "", row.laboratory_name ?? ""]));
  const authorLabels = Object.fromEntries(all.flatMap((row) => (row.author_slugs ?? []).map((slug, index) => [slug, row.authors?.[index] ?? slug])));
  const fields: FilterDef[] = [
    { name: "department", label: "Department", options: unique(all.map((row) => row.department_slug)), labels: departmentLabels },
    { name: "laboratory", label: "Laboratory", options: unique(all.map((row) => row.laboratory_slug)), labels: laboratoryLabels },
    { name: "area", label: "Research area", options: unique(all.map((row) => row.research_area_name)) },
    { name: "year", label: "Year", options: unique(all.map((row) => String(row.published_year))) },
    { name: "type", label: "Publication type", options: unique(all.map((row) => row.publication_type)), labels: PUBLICATION_TYPE_LABELS },
    { name: "author", label: "Author", options: unique(all.flatMap((row) => row.author_slugs ?? [])), labels: authorLabels },
  ];
  return (
    <>
      <JsonLd data={buildResearchPublicationsJsonLd(all)} />
      <PageHeader section="publications" count={all.length} />
      <div className="mx-auto max-w-layout space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <form method="get" className="grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-4">
          <label className="block text-sm font-medium text-ink md:col-span-2 xl:col-span-4">Search publications
            <input type="search" name="q" defaultValue={first(params.q)} placeholder="Title, abstract or DOI" className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm text-ink" />
          </label>
          {fields.map((field) => (
            <label key={field.name} className="block text-sm font-medium text-ink">{field.label}
              <select name={field.name} defaultValue={first(params[field.name])} className="mt-1 w-full rounded-md border border-line px-3 py-2 text-sm text-ink">
                <option value="">All</option>
                {field.options.map((option) => <option key={option} value={option}>{field.labels?.[option] ?? option}</option>)}
              </select>
            </label>
          ))}
          <div className="flex items-end gap-3 md:col-span-2 xl:col-span-4">
            <button type="submit" className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep">Apply filters</button>
            <Link href="/research/publications" className="text-sm font-semibold text-brand-deep hover:underline">Clear</Link>
          </div>
        </form>
        <p className="text-sm text-ink-muted">{results.length} matching publications</p>
        {results.length === 0 ? <EmptyState title="No publications match these filters" message="Try a broader search or clear one of the filters." /> : <ul className="grid gap-4 md:grid-cols-2">{results.map((publication) => <li key={publication.id}><PublicationItem publication={publication} /></li>)}</ul>}
      </div>
    </>
  );
}

export async function ResearchListPage({ section, searchParams }: { section: ResearchListSection; searchParams: SearchParams }) {
  if (section === "publications") return <PublicationSearch params={searchParams} />;
  const landing = await getResearchLanding();
  if (section === "impact") {
    return (
      <>
        <PageHeader section={section} count={landing.impact.length} />
        <div className="mx-auto max-w-layout space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <p className="max-w-measure text-sm leading-relaxed text-ink-muted">Counts are calculated from published RMS records and refreshed on a schedule. A metric configured to show zero remains visible at zero.</p>
          <ResearchImpactGrid rows={landing.impact} config={landing.impactConfig} />
        </div>
      </>
    );
  }
  if (section === "opportunities") {
    const opportunities = landing.navigation.opportunities;
    return (
      <>
        <PageHeader section={section} count={opportunities.length} />
        <div className="mx-auto max-w-layout px-4 py-10 sm:px-6 lg:px-8">
          {opportunities.length === 0 ? <EmptyState title="No published research opportunities" message="Opportunities appear here once configured in the Research hub." /> : (
            <ul className="grid gap-4 md:grid-cols-2">{opportunities.map((opportunity) => (
              <li key={`${opportunity.label}-${opportunity.href}`} className="rounded-lg border border-line bg-white p-5">
                <h2 className="text-lg font-semibold text-ink">{opportunity.label}</h2>
                {opportunity.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{opportunity.description}</p> : null}
                <Link href={opportunity.href} className="mt-3 inline-block text-sm font-semibold text-brand-deep hover:underline">Explore opportunity</Link>
              </li>
            ))}</ul>
          )}
        </div>
      </>
    );
  }
  const rows = await getResearchList(section as Exclude<ResearchListSection, "publications" | "impact" | "opportunities">);
  const defs = filtersFor(section, rows);
  const filtered = filterRows(rows, defs, searchParams);
  const basePath = `/research/${section}`;
  return (
    <>
      <PageHeader section={section} count={filtered.length} />
      <div className="mx-auto max-w-layout space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {defs.length > 0 ? <div className="grid gap-4 md:grid-cols-2">{defs.map((def) => <FilterChips key={def.name} basePath={basePath} params={searchParams} {...def} />)}</div> : null}
        {renderList(section as Exclude<ResearchListSection, "publications" | "impact" | "opportunities">, filtered)}
      </div>
    </>
  );
}

import Link from "next/link";
import type {
  ResearchDepartment,
  ResearchImpact,
  ResearchIp,
  ResearchLaboratory,
  ResearchPartnership,
  ResearchProgram,
  ResearchProject,
  ResearchPublication,
  ResearchPublicationSearch,
  ResearchResource,
  ResearchTechnology,
  Researcher,
} from "@innovasci/db";
import {
  IP_TYPE_LABELS,
  PARTNER_TYPE_LABELS,
  PUBLICATION_TYPE_LABELS,
  RESEARCHER_KIND_LABELS,
  RESEARCH_PROJECT_STATE_LABELS,
  RESOURCE_ACCESS_LABELS,
  RESOURCE_TYPE_LABELS,
  TECHNOLOGY_TYPE_LABELS,
  labelFor,
} from "@/lib/research-labels";
import type { ImpactConfig } from "@/lib/research";

function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "cyan" }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        tone === "cyan" ? "bg-brand-cyan/15 text-brand-deep" : "bg-surface text-ink-muted"
      }`}
    >
      {children}
    </span>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-ink-muted">{children}</p>;
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-ink">{value}</dd>
    </div>
  );
}

export function DepartmentCard({ department }: { department: ResearchDepartment }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
        {department.acronym ?? "Department"}
      </p>
      <h3 className="mt-2 text-lg font-semibold leading-snug text-ink">{department.name}</h3>
      {department.overview ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{department.overview}</p> : null}
      {department.research_areas && department.research_areas.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Research areas">
          {department.research_areas.map((area) => (
            <li key={area}>
              <Badge>{area}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
        <Count value={department.laboratory_count ?? 0} label="Laboratories" />
        <Count value={department.program_count ?? 0} label="Programs" />
        <Count value={department.researcher_count ?? 0} label="Researchers" />
        <Count value={department.publication_count ?? 0} label="Publications" />
      </dl>
    </article>
  );
}

function platformList(value: ResearchLaboratory["platforms"]): Array<{ id: string; slug: string; name: string }> {
  if (!Array.isArray(value)) return [];
  return value.flatMap((platform) => {
    if (!platform || typeof platform !== "object") return [];
    const item = platform as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.slug !== "string" || typeof item.name !== "string") return [];
    return [{ id: item.id, slug: item.slug, name: item.name }];
  });
}

export function LaboratoryCard({ laboratory }: { laboratory: ResearchLaboratory }) {
  const platforms = platformList(laboratory.platforms);
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
            {laboratory.domain_group ?? "Laboratory"}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-ink">{laboratory.name}</h3>
          <Meta>{laboratory.department_name}</Meta>
        </div>
      </div>
      {laboratory.overview ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{laboratory.overview}</p> : null}
      {laboratory.capabilities && laboratory.capabilities.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Laboratory capabilities">
          {laboratory.capabilities.map((capability) => (
            <li key={capability}>
              <Badge>{capability}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      {platforms.length > 0 ? (
        <div className="mt-auto border-t border-line pt-4">
          <ul className="flex flex-wrap gap-2" aria-label="Laboratory platforms">
            {platforms.map((platform) => (
              <li key={platform.id}>
                <Link
                  href={`/platforms/${platform.slug}`}
                  className="inline-flex rounded-full bg-brand-navy px-3 py-1 text-xs font-medium text-white hover:bg-brand-deep"
                >
                  Uses {platform.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

export function ResearchProgramCard({ program }: { program: ResearchProgram }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{program.department_name}</p>
      <h3 className="mt-1 text-lg font-semibold text-ink">{program.name}</h3>
      {program.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{program.summary}</p> : null}
      {program.objectives && program.objectives.length > 0 ? (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
          {program.objectives.slice(0, 3).map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-auto border-t border-line pt-4 text-xs text-ink-muted">
        {program.project_count ?? 0} published {program.project_count === 1 ? "project" : "projects"}
      </p>
    </article>
  );
}

export function ResearchProjectCard({ project }: { project: ResearchProject }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="cyan">{labelFor(RESEARCH_PROJECT_STATE_LABELS, project.state)}</Badge>
        {project.flagship ? <Badge>Flagship</Badge> : null}
        {project.collaborative ? <Badge>Collaborative</Badge> : null}
        {project.translational ? <Badge>Translational</Badge> : null}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-ink">{project.name}</h3>
      {project.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{project.summary}</p> : null}
      <dl className="mt-auto grid gap-1 border-t border-line pt-4 text-xs text-ink-muted">
        <div>
          <dt className="inline font-semibold text-ink">Department: </dt>
          <dd className="inline">{project.department_name}</dd>
        </div>
        {project.program_name ? (
          <div>
            <dt className="inline font-semibold text-ink">Program: </dt>
            <dd className="inline">{project.program_name}</dd>
          </div>
        ) : null}
        {project.laboratory_name ? (
          <div>
            <dt className="inline font-semibold text-ink">Laboratory: </dt>
            <dd className="inline">{project.laboratory_name}</dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}

export function ResearcherCard({ researcher }: { researcher: Researcher }) {
  const initials = (researcher.name ?? "")
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-navy text-sm font-semibold text-white"
        >
          {initials}
        </span>
        <div>
          <h3 className="text-lg font-semibold text-ink">{researcher.name}</h3>
          <Meta>{researcher.role_title}</Meta>
        </div>
      </div>
      <p className="mt-3">
        <Badge>{labelFor(RESEARCHER_KIND_LABELS, researcher.researcher_kind, "Researcher")}</Badge>
      </p>
      {researcher.bio ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{researcher.bio}</p> : null}
      <div className="mt-auto border-t border-line pt-4 text-xs text-ink-muted">
        {researcher.department_name ? <p>{researcher.department_name}</p> : null}
        {researcher.laboratory_name ? <p>{researcher.laboratory_name}</p> : null}
        {researcher.orcid ? (
          <a
            href={`https://orcid.org/${researcher.orcid}`}
            className="mt-1 inline-block text-brand-deep hover:underline"
            rel="noreferrer"
            target="_blank"
          >
            ORCID {researcher.orcid}
          </a>
        ) : null}
      </div>
    </article>
  );
}

type PublicationLike = ResearchPublication | ResearchPublicationSearch;

export function PublicationItem({ publication }: { publication: PublicationLike }) {
  const authors = publication.authors ?? [];
  return (
    <article className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="cyan">{labelFor(PUBLICATION_TYPE_LABELS, publication.publication_type, "Publication")}</Badge>
        <Badge>{publication.published_year}</Badge>
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug text-ink">{publication.title}</h3>
      {authors.length > 0 ? <p className="mt-1 text-sm text-ink-muted">{authors.join(", ")}</p> : null}
      {publication.abstract ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{publication.abstract}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">
        {[publication.department_name, publication.laboratory_name, publication.research_area_name]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        {publication.doi ? (
          <a
            href={`https://doi.org/${publication.doi}`}
            className="font-semibold text-brand-deep hover:underline"
            rel="noreferrer"
            target="_blank"
          >
            DOI {publication.doi}
          </a>
        ) : null}
        {publication.url ? (
          <a
            href={publication.url}
            className="font-semibold text-brand-deep hover:underline"
            rel="noreferrer"
            target="_blank"
          >
            Read publication
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function ResearchResourceItem({ resource }: { resource: ResearchResource }) {
  return (
    <article className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap gap-2">
        <Badge tone="cyan">{labelFor(RESOURCE_TYPE_LABELS, resource.resource_type, "Resource")}</Badge>
        <Badge>{labelFor(RESOURCE_ACCESS_LABELS, resource.access_level, "Access")}</Badge>
      </div>
      <h3 className="mt-3 text-lg font-semibold text-ink">{resource.name}</h3>
      {resource.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{resource.description}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">
        {[resource.department_name, resource.program_name, resource.project_name].filter(Boolean).join(" · ")}
      </p>
      {resource.license ? <p className="mt-1 text-xs text-ink-muted">License: {resource.license}</p> : null}
      {resource.url ? (
        <a
          href={resource.url}
          className="mt-3 inline-block text-sm font-semibold text-brand-deep hover:underline"
          rel="noreferrer"
          target="_blank"
        >
          Access resource
        </a>
      ) : null}
    </article>
  );
}

export function ResearchTechnologyCard({ technology }: { technology: ResearchTechnology }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
      <Badge tone="cyan">{labelFor(TECHNOLOGY_TYPE_LABELS, technology.technology_type, "Technology")}</Badge>
      <h3 className="mt-3 text-lg font-semibold text-ink">{technology.name}</h3>
      {technology.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{technology.summary}</p> : null}
      <div className="mt-auto border-t border-line pt-4 text-sm">
        {technology.platform_slug && technology.platform_name ? (
          <Link href={`/platforms/${technology.platform_slug}`} className="font-semibold text-brand-deep hover:underline">
            Built on {technology.platform_name}
          </Link>
        ) : null}
        {technology.department_name ? <p className="mt-1 text-xs text-ink-muted">{technology.department_name}</p> : null}
      </div>
    </article>
  );
}

export function ResearchIpCard({ item }: { item: ResearchIp }) {
  return (
    <article className="rounded-lg border border-line bg-white p-5">
      <Badge tone="cyan">{labelFor(IP_TYPE_LABELS, item.ip_type, "IP")}</Badge>
      <h3 className="mt-3 text-lg font-semibold text-ink">{item.title}</h3>
      {item.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.summary}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">
        {item.department_name ? `${item.department_name} · ` : ""}
        {item.granted_on ? `Granted ${item.granted_on}` : item.filed_on ? `Filed ${item.filed_on}` : "Status not published"}
      </p>
    </article>
  );
}

export function ResearchPartnershipCard({ partnership }: { partnership: ResearchPartnership }) {
  return (
    <article className="rounded-lg border border-line bg-white p-5">
      <Badge tone="cyan">{labelFor(PARTNER_TYPE_LABELS, partnership.partner_type, "Partner")}</Badge>
      <h3 className="mt-3 text-lg font-semibold text-ink">{partnership.name}</h3>
      {partnership.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{partnership.summary}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">
        {[partnership.country, partnership.department_name].filter(Boolean).join(" · ")}
      </p>
    </article>
  );
}

export function ResearchImpactGrid({
  rows,
  config,
}: {
  rows: ResearchImpact[];
  config: ImpactConfig;
}) {
  const values = new Map(rows.map((row) => [row.metric, Number(row.value)]));
  const visible = config.metrics.filter((metric) => metric.enabled);
  if (visible.length === 0) return null;
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {visible.map((metric) => {
        const value = values.get(metric.key) ?? 0;
        if (value === 0 && !config.show_zero) return null;
        return (
          <div key={metric.key} className="rounded-lg border border-line bg-white p-5">
            <dd className="text-3xl font-semibold text-brand-navy">
              {new Intl.NumberFormat("en-GB").format(value)}
            </dd>
            <dt className="mt-1 text-sm text-ink-muted">{metric.label}</dt>
          </div>
        );
      })}
    </dl>
  );
}

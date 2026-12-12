import Link from "next/link";
import { Breadcrumbs } from "./breadcrumbs";
import { EmptyState } from "./empty-state";
import { PartnershipBadge } from "./program-card";
import { StageProgress } from "./stage-progress";
import type { ProgramDetail } from "@/lib/data";

const DEFAULT_SECTIONS = [
  "overview",
  "scientific_area",
  "indication_application",
  "scientific_rationale",
  "current_development_stage",
  "development_timeline",
  "key_milestones",
  "computational_work",
  "experimental_validation",
  "data_evidence",
  "platform_technologies",
  "related_models",
  "publications",
  "ip_licensing",
  "partnerships",
  "contact",
] as const;

const SECTION_LABELS: Record<string, string> = {
  overview: "Program overview",
  scientific_area: "Scientific area",
  indication_application: "Indication / application",
  scientific_rationale: "Scientific rationale",
  current_development_stage: "Current development stage",
  development_timeline: "Development timeline",
  key_milestones: "Key milestones",
  computational_work: "Computational work",
  experimental_validation: "Experimental validation",
  data_evidence: "Data / evidence",
  platform_technologies: "Platform technologies used",
  related_models: "Related models",
  publications: "Publications",
  ip_licensing: "IP / licensing status",
  partnerships: "Partnerships",
  contact: "Contact / partnership",
};

type DetailSection = { type?: unknown; enabled?: unknown; position?: unknown };

function humanize(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(formatValue).filter(Boolean).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function firstText(metadata: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = formatValue(metadata[key]).trim();
    if (value) return value;
  }
  return "";
}

export function ProgramDetailView({ detail }: { detail: ProgramDetail }) {
  const { program, pipeline, platform, stages, milestones, links, technologies } = detail;
  const domainHref = program.domain_slug
    ? `/pipelines/${platform.slug}/${program.domain_slug}`
    : `/pipelines/${platform.slug}`;
  const metadata = (program.domain_metadata ?? {}) as Record<string, unknown>;
  const configured = Array.isArray(program.detail_sections)
    ? (program.detail_sections as DetailSection[])
    : [];
  const configuredTypes = configured
    .filter((section) => typeof section?.type === "string" && section.enabled !== false)
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    .map((section) => section.type as string);
  const sectionOrder = configured.length > 0 ? configuredTypes : [...DEFAULT_SECTIONS];

  const scientificAreas = program.scientific_domain ?? [];
  const milestonesWithDates = milestones.filter((milestone) => milestone.event_date);
  const relatedModels = links.filter((link) => link.link_type === "related_model");
  const publications = links.filter((link) => link.link_type === "publication");
  const metadataEntries = Object.entries(metadata).filter(([, value]) => formatValue(value).trim());

  function sectionBody(type: string) {
    switch (type) {
      case "overview": {
        const text = program.description?.trim() || firstText(metadata, ["overview"]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "scientific_area":
        return scientificAreas.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {scientificAreas.map((area) => (
              <li key={area} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-muted">
                {area}
              </li>
            ))}
          </ul>
        ) : null;
      case "indication_application": {
        const text = firstText(metadata, [
          "indication",
          "application",
          "target",
          "target_seed_system",
          "therapeutic_area",
          "agricultural_domain",
          "material_domain",
        ]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "scientific_rationale": {
        const text = firstText(metadata, ["scientific_rationale", "rationale"]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "current_development_stage":
        return (
          <StageProgress
            stages={stages}
            currentStageKey={program.current_stage_key ?? null}
            label={pipeline?.name ?? "Program"}
          />
        );
      case "development_timeline":
        return milestonesWithDates.length > 0 ? (
          <ol className="space-y-3">
            {milestonesWithDates.map((milestone) => (
              <li key={milestone.id} className="flex gap-3">
                <span aria-hidden="true" className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-deep" />
                <div>
                  <p className="text-sm font-medium text-ink">{milestone.title ?? humanize(milestone.stage_key)}</p>
                  <p className="text-xs text-ink-muted">
                    {milestone.event_date} · {milestone.state}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : null;
      case "key_milestones":
        return milestones.length > 0 ? (
          <ol className="space-y-3">
            {milestones.map((milestone) => (
              <li key={milestone.id} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                    milestone.state === "completed"
                      ? "bg-brand-deep"
                      : milestone.state === "active"
                        ? "bg-brand-cyan ring-2 ring-brand-cyan/30"
                        : "bg-line"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-ink">{milestone.title ?? humanize(milestone.stage_key)}</p>
                  <p className="text-xs capitalize text-ink-muted">
                    {milestone.state}
                    {milestone.event_date ? ` · ${milestone.event_date}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-ink-muted">No dated milestones are published for this program.</p>
        );
      case "computational_work": {
        const text = firstText(metadata, [
          "computational_work",
          "computational_studies",
          "computational_laboratory_field_studies",
        ]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "experimental_validation": {
        const text = firstText(metadata, [
          "experimental_validation",
          "laboratory_studies",
          "field_studies",
        ]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "data_evidence": {
        const text = firstText(metadata, ["data_evidence", "evidence"]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
      case "platform_technologies":
        return technologies.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <li
                key={technology.id}
                className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-muted"
              >
                {technology.label}
              </li>
            ))}
          </ul>
        ) : null;
      case "related_models":
      case "publications": {
        const selected = type === "publications" ? publications : relatedModels;
        return selected.length > 0 ? (
          <ul className="flex flex-wrap gap-3">
            {selected.map((link) => (
              <li key={link.id}>
                {link.url ? (
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-brand-deep hover:border-brand-deep"
                  >
                    {link.label || link.link_type}
                  </a>
                ) : (
                  <span className="inline-flex rounded-md border border-line bg-muted px-3 py-2 text-sm text-ink-muted">
                    {link.label || link.link_type}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : null;
      }
      case "ip_licensing":
        return program.licensing_status ? (
          <p className="text-sm font-medium text-ink">{program.licensing_status}</p>
        ) : null;
      case "partnerships":
        return program.partnership_status ? (
          <div>
            <PartnershipBadge status={program.partnership_status} />
            <p className="mt-2 text-sm text-ink-muted">
              This status is shown because an authorized Super Admin confirmed it for this program.
            </p>
          </div>
        ) : null;
      case "contact":
        return (
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric"
            >
              Contact
            </Link>
            <Link
              href="/collaborations/partner-with-us"
              className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand-deep"
            >
              Partner with us
            </Link>
          </div>
        );
      default: {
        const text = firstText(metadata, [type]);
        return text ? <p className="max-w-measure text-sm leading-relaxed text-ink-muted">{text}</p> : null;
      }
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Pipelines", href: "/pipelines" },
          { label: platform.name, href: `/pipelines/${platform.slug}` },
          ...(pipeline?.domain_slug && pipeline.domain
            ? [{ label: pipeline.domain, href: domainHref }]
            : []),
          { label: program.name ?? "Program" },
        ]}
      />

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">
            {pipeline?.domain ?? pipeline?.name ?? "Research program"}
          </p>
          <h1 className="mt-2 max-w-4xl text-balance text-3xl font-semibold text-ink sm:text-4xl">
            {program.name}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {platform.name} · {pipeline?.name ?? "Pipeline"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize text-ink-muted">
            {(program.status ?? "active").replaceAll("_", " ")}
          </span>
          <PartnershipBadge status={program.partnership_status} />
        </div>
      </div>

      <div className="mt-8 space-y-8">
        {sectionOrder.map((type) => {
          const body = sectionBody(type);
          if (!body) return null;
          return (
            <section key={type} aria-labelledby={`program-section-${type}`}>
              <h2 id={`program-section-${type}`} className="text-lg font-semibold text-ink">
                {SECTION_LABELS[type] ?? humanize(type)}
              </h2>
              <div className="mt-3">{body}</div>
            </section>
          );
        })}
      </div>

      <section aria-labelledby="program-facts-heading" className="mt-8 rounded-lg border border-line bg-white p-5">
        <h2 id="program-facts-heading" className="text-lg font-semibold text-ink">
          Program facts
        </h2>
        <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
          <div>
            <dt className="text-ink-muted">Pipeline</dt>
            <dd className="font-medium text-ink">
              <Link href={`/pipelines/${platform.slug}`} className="hover:text-brand-deep">
                {pipeline?.name ?? "—"}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Platform</dt>
            <dd className="font-medium text-ink">
              <Link href={`/platforms/${platform.slug}`} className="hover:text-brand-deep">
                {platform.name}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Scientific area</dt>
            <dd className="font-medium text-ink">
              {scientificAreas.length > 0 ? scientificAreas.join(", ") : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">End product</dt>
            <dd className="font-medium text-ink">{program.product_type || "—"}</dd>
          </div>
          {program.licensing_status ? (
            <div>
              <dt className="text-ink-muted">Licensing status</dt>
              <dd className="font-medium text-ink">{program.licensing_status}</dd>
            </div>
          ) : null}
          {metadataEntries.map(([key, value]) => (
            <div key={key}>
              <dt className="text-ink-muted">{humanize(key)}</dt>
              <dd className="font-medium text-ink">{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-10">
        <Link
          href={domainHref}
          className="text-sm font-semibold text-brand-deep underline-offset-4 hover:underline"
        >
          ← Back to {pipeline?.domain ?? platform.name} pipeline
        </Link>
      </p>
    </div>
  );
}

export function ProgramNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <EmptyState
        title="Program not found"
        message="This program is not published, or the address is incorrect."
        action={{ label: "View all pipelines", href: "/pipelines" }}
      />
    </div>
  );
}

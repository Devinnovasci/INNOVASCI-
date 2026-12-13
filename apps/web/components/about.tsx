import Link from "next/link";
import type { ReactNode } from "react";
import {
  ABOUT_LOCKED_SECTIONS,
  ABOUT_SECTION_TITLES,
  peopleForGroups,
  type AboutData,
  type AboutImpactMetric,
  type AboutMilestone,
  type AboutPerson,
  type AboutPresence,
  type AboutSection,
  type AboutSectionType,
} from "@/lib/about";
import type { GraphCategory, GraphEdgeInput, GraphNodeInput } from "@/lib/graph";
import { SITE_NAME } from "@/lib/site";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { EmptyState } from "./empty-state";
import { RelationshipGraph } from "./relationship-graph";

const TEASER_PREFIXES = ["/platforms", "/research", "/collaborations", "/media-insights", "/branches"];

function content(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function text(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value.trim() : "";
}

function strings(source: Record<string, unknown>, key: string): string[] {
  const value = source[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim() !== "") : [];
}

function records(source: Record<string, unknown>, key: string): Array<Record<string, unknown>> {
  const value = source[key];
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) =>
    item && typeof item === "object" && !Array.isArray(item) ? [item as Record<string, unknown>] : [],
  );
}

function cta(source: Record<string, unknown>, key: string): { label: string; href: string } | null {
  const value = content(source[key]);
  const label = text(value, "label");
  const href = text(value, "href");
  return label && href.startsWith("/") && !href.startsWith("//") ? { label, href } : null;
}

function safeHref(href: string, prefixes = TEASER_PREFIXES): string | null {
  if (!href.startsWith("/") || href.startsWith("//")) return null;
  return prefixes.some((prefix) => href === prefix || href.startsWith(`${prefix}/`) || href.startsWith(`${prefix}#`))
    ? href
    : null;
}

function truncate(value: string | null | undefined, length = 190): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > length ? `${trimmed.slice(0, length - 1).trimEnd()}…` : trimmed;
}

function dateLabel(value: string | null, precision: string | null): string | null {
  if (!value) return null;
  if (precision === "year") return value.slice(0, 4);
  if (precision === "month") return value.slice(0, 7);
  return value;
}

function SectionShell({
  type,
  section,
  children,
  id,
  className = "",
}: {
  type: AboutSectionType;
  section?: AboutSection;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  const heading = section?.title?.trim() || ABOUT_SECTION_TITLES[type] || type.replace(/_/g, " ");
  return (
    <section
      id={id ?? `about-${type}`}
      data-about-section={type}
      aria-labelledby={`about-${type}-heading`}
      className={`scroll-mt-24 ${className}`}
    >
      <h2 id={`about-${type}-heading`} className="text-2xl font-semibold text-ink sm:text-3xl">
        {heading}
      </h2>
      {section?.subtitle ? <p className="mt-2 max-w-measure text-base text-ink-muted">{section.subtitle}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function PeopleCards({ people, emptyTitle = "No published items yet" }: { people: AboutPerson[]; emptyTitle?: string }) {
  if (people.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        message="People appear only after their profile and consent are published."
      />
    );
  }
  return (
    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {people.map((person) => (
        <li key={person.id} className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-lg font-semibold text-ink">{person.full_name}</h3>
          {person.position_title ? <p className="mt-1 text-sm font-medium text-brand-deep">{person.position_title}</p> : null}
          {person.short_bio ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{person.short_bio}</p> : null}
          {person.expertise.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${person.full_name} expertise`}>
              {person.expertise.map((item) => (
                <li key={item} className="rounded-full bg-muted px-2.5 py-1 text-xs text-ink-muted">{item}</li>
              ))}
            </ul>
          ) : null}
          {person.links.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-3 text-sm">
              {person.links.map((link) => (
                <li key={`${person.id}-${link.url}`}>
                  <a
                    href={link.url}
                    rel="noopener noreferrer"
                    target="_blank"
                    className="font-semibold text-brand-deep hover:text-brand-electric"
                  >
                    {link.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function BranchLanes({ data }: { data: AboutData }) {
  if (data.branches.length === 0) {
    return (
      <EmptyState
        title="Organization will be published once confirmed"
        message="The organization view is generated from published Branches records, never from a second org chart."
      />
    );
  }
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {data.branches.map((group) => (
        <div key={group.id} className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">{group.name}</h3>
          <ul className="mt-3 space-y-3">
            {group.branches.map((branch) => {
              const href =
                branch.destinationType === "INTERNAL" && branch.internalRoute
                  ? branch.internalRoute
                  : branch.externalUrl;
              return (
                <li key={branch.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    {href ? (
                      <Link href={href} className="font-semibold text-ink hover:text-brand-deep">
                        {branch.name}
                      </Link>
                    ) : (
                      <span className="font-semibold text-ink">{branch.name}</span>
                    )}
                    {branch.destinationType === "EXTERNAL" ? (
                      <span className="rounded-full border border-line px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-ink-muted">
                        Independent platform
                      </span>
                    ) : null}
                  </div>
                  {branch.shortDescription ? (
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">{truncate(branch.shortDescription, 150)}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function PresenceMap({ rows }: { rows: AboutPresence[] }) {
  const located = rows.filter((row) => row.lat !== null && row.lng !== null);
  if (located.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white p-4">
      <svg viewBox="0 0 360 180" role="img" aria-labelledby="about-presence-map-title" className="h-auto w-full min-w-[34rem]">
        <title id="about-presence-map-title">Confirmed InnovaSci locations</title>
        <rect x="0" y="0" width="360" height="180" fill="var(--surface-muted)" />
        {located.map((row) => {
          const x = Math.max(6, Math.min(354, Number(row.lng) + 180));
          const y = Math.max(6, Math.min(174, 90 - Number(row.lat)));
          return (
            <g key={row.id}>
              <circle cx={x} cy={y} r="4" fill="var(--brand-blue)" />
              <text x={x + 7} y={y + 3} className="fill-[var(--text)] text-[8px]">{row.name}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function MetricCards({ metrics }: { metrics: AboutImpactMetric[] }) {
  if (metrics.length === 0) {
    return <EmptyState title="Impact data will be published once verified" message="Every metric requires an as-of date and a source note before publication." />;
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map((metric) => (
        <li key={metric.id} className="rounded-lg border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{metric.category.replace(/_/g, " ")}</p>
          <p className="mt-2 text-3xl font-semibold text-ink">
            {metric.value_numeric ?? metric.value_text ?? "—"}
            {metric.unit ? <span className="ml-1 text-base font-medium text-ink-muted">{metric.unit}</span> : null}
          </p>
          <p className="mt-2 font-semibold text-ink">{metric.label}</p>
          <p className="mt-2 text-xs text-ink-muted">As of {metric.as_of}</p>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">Source: {metric.source_note}</p>
        </li>
      ))}
    </ul>
  );
}

function MilestoneList({ milestones }: { milestones: AboutMilestone[] }) {
  if (milestones.length === 0) {
    return <EmptyState title="No published items yet" message="Milestones appear only after a confirmed date and approval." />;
  }
  return (
    <ol className="space-y-4 border-l border-line pl-5">
      {milestones.map((item) => (
        <li key={item.id} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.45rem] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-cyan" />
          {item.event_date ? (
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{dateLabel(item.event_date, item.date_precision)}</p>
          ) : item.stage_label ? (
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{item.stage_label}</p>
          ) : null}
          <p className="mt-1 font-semibold text-ink">{item.title}</p>
          {item.description ? <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.description}</p> : null}
        </li>
      ))}
    </ol>
  );
}

function PlatformGrid({ data, limit = 8 }: { data: AboutData; limit?: number }) {
  const platforms = data.platformMenu.flatMap((category) => category.platforms).slice(0, limit);
  if (platforms.length === 0) {
    return (
      <EmptyState
        title="Technology will be published once confirmed"
        message="Platform records appear here only after publication. ModelForge and ModelGateway remain standalone entries."
      />
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {platforms.map((platform) => (
        <li key={platform.id} className="rounded-lg border border-line bg-white p-5">
          <Link href={`/platforms/${platform.slug}`} className="font-semibold text-brand-deep hover:text-brand-electric">
            {platform.name}
          </Link>
          {platform.tagline ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{truncate(platform.tagline, 140)}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function ResearchTeaser({ data }: { data: AboutData }) {
  const departments = data.researchDepartments.slice(0, 2);
  const projects = data.researchProjects.slice(0, 2);
  if (departments.length === 0 && projects.length === 0) {
    return (
      <EmptyState
        title="Research will be published once confirmed"
        message="Research departments and projects are teasers only. Their authoritative detail lives on the Research site."
      />
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {departments.map((row) => (
        <li key={String(row.id)} className="rounded-lg border border-line bg-white p-5">
          <Link href={`/research/iird/departments/${String(row.slug)}`} className="font-semibold text-brand-deep hover:text-brand-electric">
            {String(row.name)}
          </Link>
          {row.overview ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{truncate(String(row.overview), 160)}</p> : null}
        </li>
      ))}
      {projects.map((row) => (
        <li key={String(row.id)} className="rounded-lg border border-line bg-white p-5">
          <Link href={`/research/iird/projects/${String(row.slug)}`} className="font-semibold text-brand-deep hover:text-brand-electric">
            {String(row.name)}
          </Link>
          {row.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{truncate(String(row.summary), 160)}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function NewsTeaser({ data }: { data: AboutData }) {
  if (data.news.length === 0) {
    return <EmptyState title="No published news yet" message="News and insights appear here only after publication." />;
  }
  const hrefFor = (item: AboutData["news"][number]): string => {
    const map: Record<string, string> = {
      news: "news",
      press_release: "news",
      insight: "insights",
      blog: "insights",
      event: "events",
      media_coverage: "coverage",
    };
    const section = map[item.content_type];
    return section ? `/media-insights/${section}/${item.slug}` : "/media-insights";
  };
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {data.news.map((item) => (
        <li key={item.id} className="rounded-lg border border-line bg-white p-5">
          <Link href={hrefFor(item)} className="font-semibold text-brand-deep hover:text-brand-electric">
            {item.title}
          </Link>
          {item.excerpt ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{truncate(item.excerpt, 180)}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function sectionBody(type: AboutSectionType, data: AboutData, section: AboutSection | undefined, peopleGroups?: readonly string[]) {
  const body = content(section?.content);

  if (type === "company_intro") {
    const heading = text(body, "heading");
    const short = text(body, "body");
    const long = text(body, "long_body");
    const areas = strings(body, "primary_areas");
    if (!heading && !short && !long && areas.length === 0) {
      return <EmptyState title="Company profile will be published once approved" message="The company introduction is CMS-managed and stays empty until approved." />;
    }
    return (
      <div className="space-y-5">
        {short ? <p className="max-w-measure text-base leading-relaxed text-ink-muted">{short}</p> : null}
        {long ? <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{long}</p> : null}
        {areas.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Primary areas">
            {areas.map((area) => <li key={area} className="rounded-full bg-muted px-3 py-1 text-sm text-ink-muted">{area}</li>)}
          </ul>
        ) : null}
      </div>
    );
  }

  if (type === "mission" || type === "vision") {
    const bodyText = text(body, "body") || text(body, "statement");
    if (!bodyText) {
      return <EmptyState title={`${type === "mission" ? "Mission" : "Vision"} will be published once approved`} message="This statement is CMS-managed and never invented." />;
    }
    return <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{bodyText}</p>;
  }

  if (type === "values_grid") {
    if (data.values.length === 0) {
      return <EmptyState title="No published values yet" message="Values are published only after confirmation." />;
    }
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.values.map((value) => (
          <li key={value.id} className="rounded-lg border border-line bg-white p-5">
            <p className="font-semibold text-ink">{value.title}</p>
            {value.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{value.description}</p> : null}
          </li>
        ))}
      </ul>
    );
  }

  if (type === "story_timeline") {
    const story = data.milestones.filter((item) => item.kind === "story");
    if (story.length === 0) {
      return <EmptyState title="No published story milestones yet" message="Story entries appear only after confirmation." />;
    }
    return <MilestoneList milestones={story} />;
  }

  if (type === "what_we_build") {
    const items = records(body, "items");
    if (items.length === 0) {
      return <EmptyState title="What we build will be published once confirmed" message="Category cards link to their authoritative Platform, Research or Branch pages." />;
    }
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const label = text(item, "label");
          const description = text(item, "description");
          const href = safeHref(text(item, "href"));
          return (
            <li key={`${label}-${index}`} className="rounded-lg border border-line bg-white p-5">
              {href ? (
                <Link href={href} className="font-semibold text-brand-deep hover:text-brand-electric">{label}</Link>
              ) : (
                <p className="font-semibold text-ink">{label}</p>
              )}
              {description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p> : null}
            </li>
          );
        })}
      </ul>
    );
  }

  if (type === "scientific_ecosystem") {
    const categories: GraphCategory[] = data.platformMenu.map((category, index) => ({
      slug: category.slug,
      name: category.name,
      order: index,
    }));
    const nodes: GraphNodeInput[] = data.platformMenu.flatMap((category) =>
      category.platforms.map((platform, index) => ({
        id: platform.id,
        slug: platform.slug,
        name: platform.name,
        acronym: platform.acronym,
        categorySlug: category.slug,
        order: index,
      })),
    );
    const edges: GraphEdgeInput[] = data.relationships.map((relationship) => ({
      id: relationship.id,
      from: relationship.from_platform_id,
      to: relationship.to_platform_id,
      kind: relationship.kind as GraphEdgeInput["kind"],
      label: relationship.label,
    }));
    return (
      <div id="technology-ecosystem" className="scroll-mt-24 space-y-6">
        <BranchLanes data={data} />
        {nodes.length > 0 ? (
          <RelationshipGraph nodes={nodes} edges={edges} categories={categories} />
        ) : (
          <EmptyState title="Scientific ecosystem will be published once confirmed" message="Branches and platform relationships are read from their authoritative records." />
        )}
      </div>
    );
  }

  if (type === "organization_tree") return <BranchLanes data={data} />;

  if (type === "people_grid") {
    const groups = peopleGroups ?? ["leadership", "scientific_leadership", "engineering_leadership", "research_team", "operations", "advisory_board"];
    const people = peopleForGroups(data, groups).slice(0, peopleGroups ? undefined : 6);
    return <PeopleCards people={people} />;
  }

  if (type === "research_teaser") {
    return (
      <div className="space-y-4">
        <ResearchTeaser data={data} />
        <Link href="/research" className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          Explore research →
        </Link>
      </div>
    );
  }

  if (type === "technology_teaser") {
    return (
      <div className="space-y-4">
        <PlatformGrid data={data} />
        <Link href="/platforms" className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          Explore platforms →
        </Link>
      </div>
    );
  }

  if (type === "global_presence") {
    if (data.presence.length === 0) {
      return <EmptyState title="Locations will be published once confirmed" message="No location is shown until an official confirmation exists." />;
    }
    return (
      <div className="space-y-5">
        <PresenceMap rows={data.presence} />
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.presence.map((row) => (
            <li key={row.id} className="rounded-lg border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{row.category.replace(/_/g, " ")}</p>
              <p className="mt-1 font-semibold text-ink">{row.name}</p>
              {[row.city, row.country].filter(Boolean).length > 0 ? (
                <p className="mt-1 text-sm text-ink-muted">{[row.city, row.country].filter(Boolean).join(", ")}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (type === "partnerships_teaser") {
    const partnerTypes = strings(body, "partner_types");
    const labels = partnerTypes.length > 0
      ? partnerTypes
      : ["Universities", "Research Institutions", "Technology Companies", "Scientific Organizations", "Pharmaceutical Organizations", "Agricultural Organizations", "Investors", "Government / Public Institutions"];
    return (
      <div className="space-y-4">
        <ul className="flex flex-wrap gap-2" aria-label="Partner categories">
          {labels.map((label) => <li key={label} className="rounded-full bg-muted px-3 py-1 text-sm text-ink-muted">{label}</li>)}
        </ul>
        <Link href="/collaborations" className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          Explore Collaborations &amp; Partnerships →
        </Link>
      </div>
    );
  }

  if (type === "impact_metrics") return <MetricCards metrics={data.metrics} />;

  if (type === "milestones") {
    const milestones = data.milestones.filter((item) => item.kind === "milestone");
    return <MilestoneList milestones={milestones} />;
  }

  if (type === "latest_news") {
    return (
      <div className="space-y-4">
        <NewsTeaser data={data} />
        <Link href="/media-insights" className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          Explore Media &amp; Insights →
        </Link>
      </div>
    );
  }

  if (type === "cta") {
    const heading = text(body, "heading");
    const bodyText = text(body, "body");
    const primary = cta(body, "primary_cta") ?? { label: "Contact InnovaSci", href: "/contact" };
    const secondary = cta(body, "secondary_cta");
    return (
      <div className="rounded-lg border border-line bg-muted p-6">
        {heading ? <p className="text-xl font-semibold text-ink">{heading}</p> : null}
        {bodyText ? <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">{bodyText}</p> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={primary.href} className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric">
            {primary.label}
          </Link>
          {secondary ? (
            <Link href={secondary.href} className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand-deep">
              {secondary.label}
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  if (type === "rich_text" || type === "image_text") {
    const bodyText = text(body, "body");
    return bodyText ? <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{bodyText}</p> : <EmptyState title="No published content yet" message="This section is CMS-managed." />;
  }

  if (type === "statistics") {
    const items = records(body, "items");
    if (items.length === 0) return <EmptyState title="Statistics will be published once verified" message="No value is shown without a verified source." />;
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => (
          <li key={index} className="rounded-lg border border-line bg-white p-5">
            <p className="text-2xl font-semibold text-ink">{text(item, "value")}</p>
            <p className="mt-1 text-sm text-ink-muted">{text(item, "label")}</p>
          </li>
        ))}
      </ul>
    );
  }

  if (type === "logo_wall" || type === "partner_grid") {
    const items = records(body, "items");
    if (items.length === 0) return <EmptyState title="Partners will be published once confirmed" message="No partner is shown without a confirmed record." />;
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const label = text(item, "label");
          const href = safeHref(text(item, "href"));
          return (
            <li key={`${label}-${index}`} className="rounded-lg border border-line bg-white p-5">
              {href ? <Link href={href} className="font-semibold text-brand-deep hover:text-brand-electric">{label}</Link> : <p className="font-semibold text-ink">{label}</p>}
            </li>
          );
        })}
      </ul>
    );
  }

  if (type === "platform_grid" || type === "technology_grid") return <PlatformGrid data={data} limit={8} />;

  if (type === "map") {
    if (data.presence.length === 0) return <EmptyState title="Locations will be published once confirmed" message="No location is shown until an official confirmation exists." />;
    return <PresenceMap rows={data.presence} />;
  }

  if (type === "video") {
    const url = text(body, "url");
    if (!url.startsWith("https://")) return <EmptyState title="Video will be published once approved" message="Only approved HTTPS video URLs are rendered." />;
    return (
      <p>
        <a href={url} rel="noopener noreferrer" target="_blank" className="font-semibold text-brand-deep hover:text-brand-electric">
          Watch the approved video<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    );
  }

  if (type === "custom_embed") {
    const url = text(body, "url");
    if (!url.startsWith("https://")) return null;
    return (
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        <iframe src={url} title={section?.title || "Approved embedded content"} loading="lazy" className="h-[28rem] w-full" />
      </div>
    );
  }

  return null;
}

export function AboutSections({
  data,
  types,
  peopleGroups,
  breadcrumbs,
}: {
  data: AboutData;
  types: readonly AboutSectionType[];
  peopleGroups?: readonly string[];
  breadcrumbs?: Crumb[];
}) {
  return (
    <div className="space-y-12">
      {types.map((type) => {
        const section = data.sections.find((item) => item.section_type === type);
        if (type === "hero") {
          const body = content(section?.content);
          const eyebrow = text(body, "eyebrow") || "ABOUT INNOVASCI";
          const heading = text(body, "heading") || `About ${SITE_NAME}`;
          const statement = text(body, "statement") || text(body, "body");
          const steps = strings(body, "visual_steps");
          const primary = cta(body, "primary_cta") ?? { label: "Explore Our Ecosystem", href: "/platforms" };
          const secondary = cta(body, "secondary_cta") ?? { label: "Explore Our Research", href: "/research" };
          return (
            <section key={type} id="about-hero" data-about-section="hero" className="bg-brand-navy text-white">
              <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                {breadcrumbs ? <Breadcrumbs tone="dark" items={breadcrumbs} /> : null}
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{eyebrow}</p>
                <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{heading}</h1>
                {statement ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{statement}</p> : null}
                <ol className="mt-7 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80" aria-label="Impact pathway">
                  {(steps.length > 0 ? steps : ["Education", "Research", "Technology", "Innovation", "Impact"]).map((step, index) => (
                    <li key={step} className="flex items-center gap-2">
                      {index > 0 ? <span aria-hidden="true">→</span> : null}
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href={primary.href} className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">{primary.label}</Link>
                  <Link href={secondary.href} className="rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">{secondary.label}</Link>
                </div>
              </div>
            </section>
          );
        }
        return (
          <SectionShell key={type} type={type} section={section} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {sectionBody(type, data, section, peopleGroups)}
          </SectionShell>
        );
      })}
    </div>
  );
}

export function AboutLandingSections({ data, breadcrumbs }: { data: AboutData; breadcrumbs?: Crumb[] }) {
  const locked = new Set<string>(ABOUT_LOCKED_SECTIONS);
  const extra = data.sections
    .filter((section) => !locked.has(section.section_type))
    .sort((left, right) => left.display_order - right.display_order)
    .map((section) => section.section_type);
  return <AboutSections data={data} types={[...ABOUT_LOCKED_SECTIONS, ...extra]} breadcrumbs={breadcrumbs} />;
}

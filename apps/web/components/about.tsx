import Image from "next/image";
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
import { RelationshipGraph } from "./relationship-graph";

const TEASER_PREFIXES = [
  "/platforms",
  "/research",
  "/collaborations",
  "/media-insights",
  "/branches",
  "/pipelines",
  "/contact",
];

const HTTPS_HREF = /^https:\/\/[^\s]+$/i;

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
  if (!label || !href) return null;
  const internal = href.startsWith("/") && !href.startsWith("//");
  return internal || HTTPS_HREF.test(href) ? { label, href } : null;
}

function isExternalHref(href: string): boolean {
  return HTTPS_HREF.test(href);
}

function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

type AboutImageData = { src: string; alt: string };

function imageData(value: unknown): AboutImageData | null {
  const record = content(value);
  const src = text(record, "src");
  const alt = text(record, "alt");
  return src && alt ? { src, alt } : null;
}

function imagesData(source: Record<string, unknown>): AboutImageData[] {
  const list = source.images;
  if (Array.isArray(list)) {
    return list.flatMap((item) => {
      const parsed = imageData(item);
      return parsed ? [parsed] : [];
    });
  }
  const single = imageData(source.image);
  return single ? [single] : [];
}

function AboutImage({
  image,
  sizes,
  priority = false,
  className = "object-cover",
}: {
  image: AboutImageData;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
    />
  );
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

function SectionNote({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-line pl-4 text-sm leading-relaxed text-ink-muted">{children}</p>
  );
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
      {section?.subtitle ? (
        <p className="mt-2 max-w-measure whitespace-pre-line text-base text-ink-muted">{section.subtitle}</p>
      ) : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function PeopleCards({ people }: { people: AboutPerson[] }) {
  if (people.length === 0) {
    return (
      <SectionNote>People profiles appear only after the person record and consent are published.</SectionNote>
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

function BranchLanes({ data, view = "organization" }: { data: AboutData; view?: "organization" | "ecosystem" }) {
  if (data.branches.length === 0) {
    return (
      <SectionNote>
        {view === "ecosystem"
          ? "The ecosystem view is generated from published platform and branch records. No branch is published yet."
          : "The organization view is generated from published Branches records. No branch is published yet."}
      </SectionNote>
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
    return <SectionNote>Impact metrics appear only when a figure has an as-of date and a source note.</SectionNote>;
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
    return <SectionNote>Milestones appear only after a confirmed date and approval.</SectionNote>;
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
      <SectionNote>
        Platform records appear here once they are published. ModelForge and ModelGateway remain standalone entries.
      </SectionNote>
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
      <SectionNote>
        Research departments and projects are teasers only. Their authoritative detail lives on the Research site.
      </SectionNote>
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
    return <SectionNote>News and insights appear here once they are published.</SectionNote>;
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
      return <SectionNote>The company introduction has not been published yet.</SectionNote>;
    }
    return (
      <div className="space-y-5">
        {heading ? <h3 className="text-xl font-semibold text-ink">{heading}</h3> : null}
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
      return (
        <SectionNote>
          The {type === "mission" ? "mission" : "vision"} statement has not been published yet.
        </SectionNote>
      );
    }
    return <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{bodyText}</p>;
  }

  if (type === "values_grid") {
    if (data.values.length === 0) {
      return <SectionNote>Values have not been published yet.</SectionNote>;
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
      return <SectionNote>Story stages have not been published yet.</SectionNote>;
    }
    return <MilestoneList milestones={story} />;
  }

  if (type === "what_we_build") {
    const items = records(body, "items");
    if (items.length === 0) {
      return <SectionNote>Category cards have not been published yet.</SectionNote>;
    }
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const label = text(item, "label");
          const description = text(item, "description");
          const platform = text(item, "platform");
          const href = safeHref(text(item, "href"));
          return (
            <li key={`${label}-${index}`} className="rounded-lg border border-line bg-white p-5">
              {href ? (
                <Link href={href} className="font-semibold text-brand-deep hover:text-brand-electric">{label}</Link>
              ) : (
                <p className="font-semibold text-ink">{label}</p>
              )}
              {description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p> : null}
              {platform ? (
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">{platform}</p>
              ) : null}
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
        <BranchLanes data={data} view="ecosystem" />
        {nodes.length > 0 ? (
          <RelationshipGraph nodes={nodes} edges={edges} categories={categories} />
        ) : (
          <SectionNote>
            The ecosystem view appears when branches and platform relationships are published.
          </SectionNote>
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
      return <SectionNote>No location is shown until it is officially confirmed.</SectionNote>;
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
          <SmartLink
            href={primary.href}
            className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric"
          >
            {primary.label}
          </SmartLink>
          {secondary ? (
            <SmartLink
              href={secondary.href}
              className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand-deep"
            >
              {secondary.label}
            </SmartLink>
          ) : null}
        </div>
      </div>
    );
  }

  if (type === "rich_text") {
    const bodyText = text(body, "body");
    return bodyText ? (
      <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{bodyText}</p>
    ) : (
      <SectionNote>This section has not been published yet.</SectionNote>
    );
  }

  if (type === "image_text") {
    const bodyText = text(body, "body");
    const heading = text(body, "heading");
    const image = imageData(body.image);
    if (!bodyText && !image && !heading) {
      return <SectionNote>This section has not been published yet.</SectionNote>;
    }
    const layout = text(body, "layout") === "left" ? "left" : "right";
    const textBlock = (
      <div className="space-y-3">
        {heading ? <h3 className="text-xl font-semibold text-ink">{heading}</h3> : null}
        {bodyText ? (
          <p className="whitespace-pre-line text-base leading-relaxed text-ink-muted">{bodyText}</p>
        ) : null}
      </div>
    );
    if (!image) return textBlock;
    return (
      <div className="grid gap-6 md:grid-cols-2 md:items-center">
        <div
          className={`relative aspect-[4/3] overflow-hidden rounded-lg bg-gradient-to-br from-brand-navy via-brand-deep to-brand-cyan/60 ${
            layout === "left" ? "md:order-1" : "md:order-2"
          }`}
        >
          <AboutImage image={image} sizes="(min-width: 768px) 50vw, 100vw" />
        </div>
        <div className={layout === "left" ? "md:order-2" : "md:order-1"}>{textBlock}</div>
      </div>
    );
  }

  if (type === "statistics") {
    const items = records(body, "items");
    if (items.length === 0) return <SectionNote>No figure is shown without a verified source.</SectionNote>;
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => (
          <li key={index} className="rounded-lg border border-line bg-white p-5">
            <p className="text-2xl font-semibold text-ink">{text(item, "value")}</p>
            <p className="mt-1 text-sm text-ink-muted">{text(item, "label")}</p>
            {text(item, "source") ? (
              <p className="mt-2 text-xs text-ink-muted">
                Source: {text(item, "source")}
                {text(item, "as_of") ? ` (${text(item, "as_of")})` : ""}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    );
  }

  if (type === "logo_wall" || type === "partner_grid") {
    const items = records(body, "items");
    if (items.length === 0) return <SectionNote>No partner is shown without a confirmed record.</SectionNote>;
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const label = text(item, "label");
          const rawHref = text(item, "href");
          const href = isExternalHref(rawHref) ? rawHref : safeHref(rawHref);
          const logo = imageData(item.logo);
          return (
            <li key={`${label}-${index}`} className="flex flex-col items-center gap-3 rounded-lg border border-line bg-white p-5 text-center">
              {logo ? (
                <div className="relative h-12 w-full">
                  <AboutImage
                    image={logo}
                    sizes="(min-width: 1280px) 18vw, (min-width: 640px) 40vw, 90vw"
                    className="object-contain"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="h-12 w-full rounded bg-gradient-to-br from-brand-navy/10 to-brand-cyan/25"
                />
              )}
              {href ? (
                <SmartLink href={href} className="font-semibold text-brand-deep hover:text-brand-electric">
                  {label}
                </SmartLink>
              ) : (
                <p className="font-semibold text-ink">{label}</p>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  if (type === "platform_grid" || type === "technology_grid") return <PlatformGrid data={data} limit={8} />;

  if (type === "map") {
    if (data.presence.length === 0) return <SectionNote>No location is shown until it is officially confirmed.</SectionNote>;
    return <PresenceMap rows={data.presence} />;
  }

  if (type === "video") {
    const url = text(body, "url");
    if (!url.startsWith("https://")) return <SectionNote>Only an approved https video link is rendered.</SectionNote>;
    const poster = imageData(body.poster);
    return (
      <div className="space-y-3">
        {poster ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-line">
            <AboutImage image={poster} sizes="(min-width: 1024px) 60vw, 100vw" />
          </div>
        ) : null}
        <p>
          <a href={url} rel="noopener noreferrer" target="_blank" className="font-semibold text-brand-deep hover:text-brand-electric">
            Watch the approved video<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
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
          const heading = text(body, "heading") || section?.title?.trim() || `About ${SITE_NAME}`;
          const statement = text(body, "statement") || text(body, "body") || section?.subtitle?.trim() || "";
          const steps = strings(body, "visual_steps");
          const images = imagesData(body);
          const primary = cta(body, "primary_cta") ?? { label: "Explore Our Ecosystem", href: "/platforms" };
          const secondary = cta(body, "secondary_cta") ?? { label: "Explore Our Research", href: "/research" };
          return (
            <section
              key={type}
              id="about-hero"
              data-about-section="hero"
              className="relative isolate overflow-hidden bg-brand-navy text-white"
            >
              {images[0] ? (
                <>
                  <AboutImage image={images[0]} sizes="100vw" priority />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-brand-navy via-brand-navy/90 to-brand-navy/50"
                  />
                </>
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-brand-navy via-[#123a8f] to-brand-cyan/40"
                />
              )}
              <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                {breadcrumbs ? <Breadcrumbs tone="dark" items={breadcrumbs} /> : null}
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{eyebrow}</p>
                <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{heading}</h1>
                {statement ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{statement}</p> : null}
                <ol className="mt-7 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80" aria-label="Impact pathway">
                  {(steps.length > 0 ? steps : ["Education", "Research", "Technology", "Commercialisation", "Impact"]).map((step, index) => (
                    <li key={step} className="flex items-center gap-2">
                      {index > 0 ? <span aria-hidden="true">→</span> : null}
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-7 flex flex-wrap gap-3">
                  <SmartLink
                    href={primary.href}
                    className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan"
                  >
                    {primary.label}
                  </SmartLink>
                  <SmartLink
                    href={secondary.href}
                    className="rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    {secondary.label}
                  </SmartLink>
                </div>
                {images.length > 1 ? (
                  <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {images.slice(1).map((image) => (
                      <li
                        key={image.src}
                        className="relative aspect-[3/2] overflow-hidden rounded-md border border-white/20"
                      >
                        <AboutImage image={image} sizes="(min-width: 640px) 30vw, 45vw" />
                      </li>
                    ))}
                  </ul>
                ) : null}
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

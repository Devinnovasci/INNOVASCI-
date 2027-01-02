/* eslint-disable @typescript-eslint/no-explicit-any */
import Image from "next/image";
import Link from "next/link";
import type { HomeData, HomeSection } from "@/lib/home";
import { sectionText } from "@/lib/home";
import { SITE_NAME } from "@/lib/site";
import { BranchLaunchLink } from "./branch-launch-link";
import { EmptyState } from "./empty-state";

function arrange<T extends { id: string }>(items: T[], section: HomeSection, fallbackLimit = 3): T[] {
  const limit = Math.min(6, Math.max(1, Number(section.data.item_limit ?? fallbackLimit)));
  const featuredIds = Array.isArray(section.data.featured_ids)
    ? (section.data.featured_ids as string[])
    : [];
  if (featuredIds.length > 0 && section.data.selection_mode !== "latest") {
    const byId = new Map(items.map((item) => [item.id, item]));
    const selected = featuredIds.map((id) => byId.get(id)).filter((item): item is T => Boolean(item));
    const selectedIds = new Set(selected.map((item) => item.id));
    return [...selected, ...items.filter((item) => !selectedIds.has(item.id))].slice(0, limit);
  }
  return items.slice(0, limit);
}

function Heading({
  id,
  eyebrow,
  heading,
  body,
  action,
}: {
  id: string;
  eyebrow: string;
  heading: string;
  body?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="type-eyebrow">{eyebrow}</p>
        <h2 id={id} className="mt-2 type-h2">
          {heading}
        </h2>
        {body ? <p className="mt-3 max-w-measure text-sm leading-relaxed text-ink-muted">{body}</p> : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          {action.label} →
        </Link>
      ) : null}
    </div>
  );
}

function Hero({ section }: { section: HomeSection }) {
  const heading = sectionText(section.data, "heading") || SITE_NAME;
  const body = sectionText(section.data, "body");
  const imageUrl = sectionText(section.data, "image_url");
  const imageAlt = sectionText(section.data, "image_alt") || "";
  const width = Number(section.data.image_width ?? 1600);
  const height = Number(section.data.image_height ?? 900);

  return (
    <section data-home-section="hero" className="relative overflow-hidden bg-brand-navy text-white">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={imageAlt}
          width={Number.isFinite(width) && width > 0 ? width : 1600}
          height={Number.isFinite(height) && height > 0 ? height : 900}
          priority
          unoptimized
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
      ) : null}
      <div className="relative mx-auto max-w-layout px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-cyan">{SITE_NAME}</p>
        <h1 className="mt-4 max-w-4xl type-display">
          {heading}
        </h1>
        {body ? <p className="mt-5 max-w-measure text-lg leading-relaxed text-white/80">{body}</p> : null}
        <div className="mt-9 flex flex-wrap gap-3">
          <Link
            href={sectionText(section.data, "primary_cta_href") || "/platforms"}
            className="inline-flex min-h-control items-center rounded-md bg-brand-cyan px-5 text-sm font-semibold text-brand-navy transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
          >
            {sectionText(section.data, "primary_cta_label") || "Explore Platforms"}
          </Link>
          <Link
            href={sectionText(section.data, "secondary_cta_href") || "/pipelines"}
            className="inline-flex min-h-control items-center rounded-md border border-white/40 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
          >
            {sectionText(section.data, "secondary_cta_label") || "Explore Pipelines"}
          </Link>
        </div>
      </div>
    </section>
  );
}

function AboutTeaser({ section, about }: { section: HomeSection; about: any }) {
  const intro = about?.sections?.find(
    (item: any) => item.section_type === "company_intro" && item.status === "published",
  );
  const content = intro?.content ?? {};
  const body =
    sectionText(content, "body") ||
    sectionText(content, "text") ||
    sectionText(content, "summary") ||
    sectionText(section.data, "body");
  return (
    <section data-home-section="about_teaser" aria-labelledby="home-about-heading">
      <Heading
        id="home-about-heading"
        eyebrow="ABOUT"
        heading={sectionText(section.data, "heading") || intro?.title || "ABOUT INNOVASCI"}
        body={body || undefined}
        action={{ label: "About InnovaSci", href: "/about" }}
      />
      {!intro ? (
        <div className="mt-6">
          <EmptyState
            title="Coming soon"
            message="Company profile will be published once approved."
            action={{ label: "Visit About", href: "/about" }}
          />
        </div>
      ) : null}
    </section>
  );
}

function Ecosystem({ section, branches }: { section: HomeSection; branches: any[] }) {
  const list = Array.isArray(branches) ? branches : [];
  return (
    <section data-home-section="ecosystem" aria-labelledby="home-ecosystem-heading">
      <Heading
        id="home-ecosystem-heading"
        eyebrow="ECOSYSTEM"
        heading={sectionText(section.data, "heading") || "SCIENTIFIC ECOSYSTEM"}
        body={sectionText(section.data, "body") || undefined}
      />
      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="Branches will be published here." action={{ label: "View branches", href: "/branches" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {list.map((group: any) => (
            <li key={group.id} className="rounded-lg border border-line bg-white p-5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">{group.name}</h3>
              {group.tagline ? <p className="mt-1 text-xs text-ink-muted">{group.tagline}</p> : null}
              <ul className="mt-4 space-y-2 border-l border-line pl-4">
                {group.branches.map((branch: any) => (
                  <li key={branch.id} className="relative">
                    <span aria-hidden="true" className="absolute -left-4 top-2 h-px w-3 bg-line" />
                    {branch.destinationType === "EXTERNAL" ? (
                      <span className="text-sm text-ink-muted">
                        {branch.name}
                        {branch.launchStatus !== "live" ? " — launching soon" : ""}
                      </span>
                    ) : (
                      <Link href={branch.internalRoute ?? "/branches"} className="text-sm font-medium text-ink hover:text-brand-deep">
                        {branch.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PlatformsTeaser({ section, platforms }: { section: HomeSection; platforms: any[] }) {
  const list = Array.isArray(platforms) ? platforms : [];
  return (
    <section data-home-section="platforms_teaser" aria-labelledby="home-platforms-heading">
      <Heading
        id="home-platforms-heading"
        eyebrow="PLATFORMS"
        heading={sectionText(section.data, "heading") || "PLATFORMS"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "View all platforms", href: "/platforms" }}
      />
      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No published platforms yet." action={{ label: "Explore platforms", href: "/platforms" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          {list.map((category: any) => (
            <li key={category.id} className="rounded-lg border border-line bg-white p-5">
              <h3 className="text-sm font-semibold text-ink">{category.name}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {(category.platforms ?? []).map((platform: any) => (
                  <li key={platform.id}>
                    <Link
                      href={`/platforms/${platform.slug}`}
                      className="inline-flex rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-brand-deep hover:border-brand-deep"
                    >
                      {platform.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PipelinesTeaser({ section, pipelines }: { section: HomeSection; pipelines: any }) {
  const summaries = pipelines?.summaries ?? [];
  const pipelineRows = pipelines?.pipelines ?? [];
  const stagesByTemplate = pipelines?.stagesByTemplate ?? {};
  const platforms = [...new Map(
    summaries
      .filter((summary: any) => summary.platform_slug && summary.platform_name)
      .map((summary: any) => [
        summary.platform_slug,
        {
          slug: summary.platform_slug,
          name: summary.platform_name,
          displayOrder: summary.display_order ?? 0,
        },
      ]),
  ).values()].sort((left: any, right: any) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name));

  return (
    <section data-home-section="pipelines_teaser" aria-labelledby="home-pipelines-heading" className="bg-surface">
      <Heading
        id="home-pipelines-heading"
        eyebrow="PIPELINES"
        heading={sectionText(section.data, "heading") || "OUR PIPELINES"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "View all pipelines", href: "/pipelines" }}
      />
      {summaries.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No published pipelines yet." action={{ label: "Explore pipelines", href: "/pipelines" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          {platforms.map((platform: any) => {
            const group = summaries.filter((summary: any) => summary.platform_slug === platform.slug);
            const programCount = group.reduce((total: number, summary: any) => total + Number(summary.program_count ?? 0), 0);
            return (
              <li key={platform.slug} className="rounded-lg border border-line bg-white p-5">
                <h3 className="text-lg font-semibold text-ink">
                  <Link href={`/pipelines/${platform.slug}`} className="rounded-sm hover:text-brand-deep">
                    {platform.name} Pipeline
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  {group.length} {group.length === 1 ? "pipeline" : "pipelines"} · {programCount} published {programCount === 1 ? "program" : "programs"}
                </p>
                <ul className="mt-4 space-y-4">
                  {group.map((summary: any) => {
                    const pipelineRow = pipelineRows.find((row: any) => row.id === summary.pipeline_id);
                    const stages = stagesByTemplate[pipelineRow?.stage_template_id ?? ""] ?? [];
                    const current = Number(summary.progress_position ?? 0);
                    return (
                      <li key={summary.pipeline_id}>
                        <Link
                          href={summary.domain_slug ? `/pipelines/${summary.platform_slug}/${summary.domain_slug}` : `/pipelines/${summary.platform_slug}`}
                          className="text-sm font-medium text-brand-deep hover:text-brand-electric"
                        >
                          {summary.domain ?? summary.pipeline_name}
                        </Link>
                        {Number(summary.program_count ?? 0) === 0 ? (
                          <p className="mt-1 text-xs text-ink-muted">No published programs yet.</p>
                        ) : (
                          <div className="mt-2">
                            <p className="text-xs text-ink-muted">
                              {summary.program_count} programs · {summary.active_count} active · {summary.advanced_count} advanced
                            </p>
                            {stages.length > 0 ? (
                              <ol className="mt-2 flex gap-1" aria-label={`Stage progress for ${summary.domain ?? summary.pipeline_name}`}>
                                {stages.map((stage: any, index: number) => (
                                  <li key={stage.id} className="flex-1">
                                    <span
                                      className={`block h-1.5 rounded-full ${index < current ? "bg-brand-deep" : "bg-line"}`}
                                      aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                      {stage.label}: {index < current ? "completed" : "pending"}
                                    </span>
                                  </li>
                                ))}
                              </ol>
                            ) : null}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function BranchesTeaser({ section, branches }: { section: HomeSection; branches: any[] }) {
  const list = Array.isArray(branches) ? branches : [];
  return (
    <section data-home-section="branches_teaser" aria-labelledby="home-branches-heading">
      <Heading
        id="home-branches-heading"
        eyebrow="BRANCHES"
        heading={sectionText(section.data, "heading") || "BRANCHES"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "View all branches", href: "/branches" }}
      />
      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="Branches will be published here." action={{ label: "Explore branches", href: "/branches" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {list.map((group: any) => (
            <li key={group.id} className="rounded-lg border border-line bg-white p-5">
              <h3 className="text-sm font-semibold text-ink">{group.name}</h3>
              {group.tagline ? <p className="mt-1 text-xs text-ink-muted">{group.tagline}</p> : null}
              <ul className="mt-4 space-y-3">
                {group.branches.map((branch: any) => (
                  <li key={branch.id} className="border-t border-line pt-3 first:border-0 first:pt-0">
                    <p className="text-sm font-medium text-ink">{branch.name}</p>
                    {branch.shortDescription ? <p className="mt-1 text-xs text-ink-muted">{branch.shortDescription}</p> : null}
                    <div className="mt-2">
                      <BranchLaunchLink {...branch} />
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ResearchTeaser({ section, research }: { section: HomeSection; research: any }) {
  const departments = (research?.departments ?? []).slice(0, 3);
  const projects = (research?.projects ?? []).slice(0, 3);
  const publications = (research?.publications ?? []).slice(0, 3);
  const empty = departments.length + projects.length + publications.length === 0;
  return (
    <section data-home-section="research_teaser" aria-labelledby="home-research-heading">
      <Heading
        id="home-research-heading"
        eyebrow="RESEARCH"
        heading={sectionText(section.data, "heading") || "RESEARCH"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "Explore research", href: "/research" }}
      />
      {empty ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No published research items yet." action={{ label: "Visit Research", href: "/research" }} />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-sm font-semibold text-ink">Departments</h3>
            <ul className="mt-3 space-y-2">
              {departments.map((item: any) => (
                <li key={item.id} className="text-sm text-ink-muted">{item.name}</li>
              ))}
            </ul>
            <Link href="/research/departments" className="mt-3 inline-block text-xs font-semibold text-brand-deep">View departments →</Link>
          </div>
          <div className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-sm font-semibold text-ink">Featured projects</h3>
            <ul className="mt-3 space-y-2">
              {projects.map((item: any) => (
                <li key={item.id} className="text-sm text-ink-muted">{item.name}</li>
              ))}
            </ul>
            <Link href="/research/projects" className="mt-3 inline-block text-xs font-semibold text-brand-deep">View projects →</Link>
          </div>
          <div className="rounded-lg border border-line bg-white p-5">
            <h3 className="text-sm font-semibold text-ink">Recent publications</h3>
            <ul className="mt-3 space-y-2">
              {publications.map((item: any) => (
                <li key={item.id} className="text-sm text-ink-muted">{item.title}</li>
              ))}
            </ul>
            <Link href="/research/publications" className="mt-3 inline-block text-xs font-semibold text-brand-deep">View publications →</Link>
          </div>
        </div>
      )}
    </section>
  );
}

function BenchmarksTeaser({ section, benchmarks }: { section: HomeSection; benchmarks: any[] }) {
  const list = arrange(Array.isArray(benchmarks) ? benchmarks : [], section);
  return (
    <section data-home-section="benchmarks_teaser" aria-labelledby="home-benchmarks-heading">
      <Heading
        id="home-benchmarks-heading"
        eyebrow="BENCHMARKS"
        heading={sectionText(section.data, "heading") || "BENCHMARKS"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "Open leaderboard", href: "/benchmarks/leaderboard" }}
      />
      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No published benchmarks yet." action={{ label: "Explore benchmarks", href: "/benchmarks" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {list.map((benchmark: any) => (
            <li key={benchmark.id} className="rounded-lg border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{benchmark.domain_name}</p>
              <h3 className="mt-2 font-semibold text-ink">
                <Link href={`/benchmarks/${benchmark.domain_slug}/${benchmark.slug}`} className="hover:text-brand-deep">
                  {benchmark.name}
                </Link>
              </h3>
              {benchmark.description ? <p className="mt-2 line-clamp-3 text-sm text-ink-muted">{benchmark.description}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MediaTeaser({ section, media }: { section: HomeSection; media: any[] }) {
  const list = arrange(Array.isArray(media) ? media : [], section);
  const routeFor = (item: any) => {
    const sectionRoute =
      item.content_type === "insight" ? "insights" :
      item.content_type === "event" ? "events" : "news";
    return `/media-insights/${sectionRoute}/${item.slug}`;
  };
  return (
    <section data-home-section="media_teaser" aria-labelledby="home-media-heading">
      <Heading
        id="home-media-heading"
        eyebrow="MEDIA & INSIGHTS"
        heading={sectionText(section.data, "heading") || "MEDIA & INSIGHTS"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "All media", href: "/media-insights" }}
      />
      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No published media items yet." action={{ label: "Visit Media & Insights", href: "/media-insights" }} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {list.slice(0, 3).map((item: any) => (
            <li key={item.id} className="rounded-lg border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{item.category_name ?? item.content_type}</p>
              <h3 className="mt-2 font-semibold text-ink">
                <Link href={routeFor(item)} className="hover:text-brand-deep">{item.title}</Link>
              </h3>
              {item.excerpt ? <p className="mt-2 line-clamp-3 text-sm text-ink-muted">{item.excerpt}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CollaborationsTeaser({ section, collaborations }: { section: HomeSection; collaborations: any }) {
  const featured = arrange(Array.isArray(collaborations?.featured) ? collaborations.featured : [], section);
  const partnerCount = Number(collaborations?.partnerCount ?? 0);
  return (
    <section data-home-section="collaborations_teaser" aria-labelledby="home-collaborations-heading">
      <Heading
        id="home-collaborations-heading"
        eyebrow="COLLABORATIONS & PARTNERSHIPS"
        heading={sectionText(section.data, "heading") || "COLLABORATIONS & PARTNERSHIPS"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "Explore collaborations", href: "/collaborations" }}
      />
      <p className="mt-4 text-sm text-ink-muted">
        {partnerCount} published {partnerCount === 1 ? "partner" : "partners"}
      </p>
      {featured.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No featured collaborations yet." action={{ label: "View collaborations", href: "/collaborations" }} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {featured.slice(0, 3).map((item: any) => (
            <li key={item.id} className="rounded-lg border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{item.partnerName}</p>
              <h3 className="mt-2 font-semibold text-ink">{item.title}</h3>
              {item.description ? <p className="mt-2 line-clamp-3 text-sm text-ink-muted">{item.description}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function InvestorsTeaser({ section, investors }: { section: HomeSection; investors: any }) {
  const announcement = investors?.announcement;
  return (
    <section data-home-section="investors_teaser" aria-labelledby="home-investors-heading">
      <Heading
        id="home-investors-heading"
        eyebrow="INVESTOR RELATIONS"
        heading={sectionText(section.data, "heading") || "INVESTOR RELATIONS"}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "Investor relations", href: "/investors" }}
      />
      {announcement ? (
        <article className="mt-6 rounded-lg border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
            {announcement.category} · Latest approved announcement
          </p>
          <h3 className="mt-2 font-semibold text-ink">
            <Link href={`/investors/announcements/${announcement.slug}`} className="hover:text-brand-deep">
              {announcement.title}
            </Link>
          </h3>
          {announcement.summary ? <p className="mt-2 text-sm text-ink-muted">{announcement.summary}</p> : null}
        </article>
      ) : (
        <div className="mt-6">
          <EmptyState title="Coming soon" message="No approved announcement has been published." action={{ label: "Investor relations", href: "/investors" }} />
        </div>
      )}
    </section>
  );
}

function CareersTeaser({ section, careers }: { section: HomeSection; careers: any }) {
  const open = Number(careers?.open_positions ?? 0);
  const research = Number(careers?.research_opportunities ?? 0);
  const internships = Number(careers?.internship_programs ?? 0);
  const total = open + research + internships;
  return (
    <section data-home-section="careers_teaser" aria-labelledby="home-careers-heading" className="bg-surface">
      <Heading
        id="home-careers-heading"
        eyebrow="CAREERS"
        heading={sectionText(section.data, "heading") || "CAREERS — Build the future of scientific intelligence with us."}
        body={sectionText(section.data, "body") || undefined}
        action={{ label: "Explore careers", href: "/careers" }}
      />
      {total === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Coming soon"
            message="No open positions, research opportunities or early-career programs are published yet."
            action={{ label: "Explore careers", href: "/careers" }}
          />
        </div>
      ) : (
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-white p-4">
            <dt className="text-xs uppercase tracking-wide text-ink-muted">Open positions</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink">{open}</dd>
          </div>
          <div className="rounded-lg border border-line bg-white p-4">
            <dt className="text-xs uppercase tracking-wide text-ink-muted">Research opportunities</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink">{research}</dd>
          </div>
          <div className="rounded-lg border border-line bg-white p-4">
            <dt className="text-xs uppercase tracking-wide text-ink-muted">Early-career programs</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink">{internships}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

function ContactCta({ section, contact }: { section: HomeSection; contact: any }) {
  const categories = Array.isArray(contact?.categories) ? contact.categories : [];
  return (
    <section data-home-section="contact_cta" aria-labelledby="home-contact-heading" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-10 text-white sm:px-10">
      <h2 id="home-contact-heading" className="type-h2">
        {sectionText(section.data, "heading") || "CONTACT"}
      </h2>
      <p className="mt-3 max-w-measure text-sm text-white/85">
        {sectionText(section.data, "body") || "Route your inquiry to the right team."}
      </p>
      {categories.length === 0 ? (
        <p className="mt-5 text-sm text-white/80">Contact routes will be published here.</p>
      ) : (
        <ul className="mt-5 flex flex-wrap gap-2">
          {categories.slice(0, 6).map((category: any) => (
            <li key={category.id}>
              <Link
                href={`/contact?category=${encodeURIComponent(category.slug)}#form`}
                className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/contact" className="mt-5 inline-flex rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
        Contact InnovaSci →
      </Link>
    </section>
  );
}

export function HomeSectionView({ section, home }: { section: HomeSection; home: HomeData }) {
  switch (section.type) {
    case "hero":
      return <Hero section={section} />;
    case "about_teaser":
      return <AboutTeaser section={section} about={home.about} />;
    case "ecosystem":
      return <Ecosystem section={section} branches={home.branches} />;
    case "platforms_teaser":
      return <PlatformsTeaser section={section} platforms={home.platforms} />;
    case "pipelines_teaser":
      return <PipelinesTeaser section={section} pipelines={home.pipelines} />;
    case "branches_teaser":
      return <BranchesTeaser section={section} branches={home.branches} />;
    case "research_teaser":
      return <ResearchTeaser section={section} research={home.research} />;
    case "benchmarks_teaser":
      return <BenchmarksTeaser section={section} benchmarks={home.benchmarks} />;
    case "media_teaser":
      return <MediaTeaser section={section} media={home.media} />;
    case "collaborations_teaser":
      return <CollaborationsTeaser section={section} collaborations={home.collaborations} />;
    case "investors_teaser":
      return <InvestorsTeaser section={section} investors={home.investors} />;
    case "careers_teaser":
      return <CareersTeaser section={section} careers={home.careers} />;
    case "contact_cta":
      return <ContactCta section={section} contact={home.contact} />;
    default:
      return null;
  }
}

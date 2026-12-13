import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchPageFrame, BranchSidebar, DetailFacts, EntityList, LifecycleLanes } from "@/components/branch-site";
import {
  getBranchPageData,
  getIirdArea,
  getIirdAreas,
  getIirdExplorerRows,
  getIirdLifecycleEdges,
  getIirdLifecycleNodes,
  getIirdPost,
  getIirdPosts,
  getIirdPositions,
  getIirdRows,
  getIirdTeam,
  getIirdTeamMembers,
  getSharedFacilities,
  getTechnologyTransfers,
  getTransferRouteTargets,
  type IirdView,
} from "@/lib/branch-sites";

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
  teams: "teams",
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
  "news-events": "News & Events",
  careers: "Careers",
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
  if (kind === "teams") return row.department_name ? String(row.department_name) : null;
  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const route = routeFrom(section);
  const { page, seo } = await getBranchPageData(BRANCH_SLUG, route);
  const recordTitle = section[0] === "teams" && section[1]
    ? (await getIirdTeam(section[1]))?.name
    : section[0] === "news-events" && section[1]
      ? (await getIirdPost(section[1]))?.title
      : null;
  const title = seo?.title?.trim() || recordTitle || page?.title || TITLES[section[0] ?? ""] || section.at(-1)?.replace(/-/g, " ") || "IIR&D";
  return {
    title,
    description: seo?.description?.trim() || undefined,
    alternates: { canonical: seo?.canonical_path || route },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function IirdSectionPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { section } = await params;
  const query = await searchParams;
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

  if (first === "teams" && second) {
    const team = await getIirdTeam(second);
    if (!team) notFound();
    const [members, { site, nav }] = await Promise.all([
      getIirdTeamMembers(String(team.id)),
      getBranchPageData(BRANCH_SLUG, route),
    ]);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(team.name) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Team membership is published only with researcher consent." />}
      >
        <DetailFacts
          facts={[
            { label: "Department", value: team.department_name ? String(team.department_name) : null },
            { label: "Members", value: String(team.member_count ?? members.length) },
          ]}
        />
        {team.description ? (
          <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{String(team.description)}</p>
        ) : null}
        {Array.isArray(team.focus) && team.focus.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {team.focus.map((item: unknown) => (
              <li key={String(item)} className="rounded-full bg-muted px-3 py-1 text-sm text-ink-muted">
                {String(item)}
              </li>
            ))}
          </ul>
        ) : null}
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-ink">Team members</h2>
          <EntityList
            items={members.map((member) => ({
              id: String(member.researcher_id),
              href: `${BASE}/researchers/${String(member.researcher_slug)}`,
              title: String(member.researcher_name),
              meta: [member.role, member.role_title].filter(Boolean).map(String).join(" · ") || null,
            }))}
            emptyTitle="No public team members yet"
            emptyMessage="Members appear only after their researcher record and consent are published."
          />
        </section>
        <Link href={`${BASE}/teams`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to teams
        </Link>
      </BranchPageFrame>
    );
  }

  if (first === "news-events" && second) {
    const post = await getIirdPost(second);
    if (!post) notFound();
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(post.title) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Research updates and events are published only after approval." />}
      >
        <DetailFacts
          facts={[
            { label: "Type", value: post.post_type ? String(post.post_type).replace(/_/g, " ") : null },
            {
              label: "Published",
              value: post.published_at ? new Date(String(post.published_at)).toISOString().slice(0, 10) : null,
            },
          ]}
        />
        {post.summary ? <p className="max-w-measure text-lg leading-relaxed text-ink">{String(post.summary)}</p> : null}
        {post.body ? (
          <div className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{String(post.body)}</div>
        ) : null}
        <Link href={`${BASE}/news-events`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to news &amp; events
        </Link>
      </BranchPageFrame>
    );
  }

  if (first && second && LIST_VIEWS[first] && !(first === "technology" && second === "transfer")) {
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

  if (first && LIST_VIEWS[first] && !(first === "technology" && second === "transfer")) {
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
    const rows = await getSharedFacilities();
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/facilities`,
          title: String(row.name),
          meta: [row.department_name, row.location].filter(Boolean).map(String).join(" · ") || null,
          summary: row.description ? String(row.description) : null,
        }))}
        emptyTitle="Facilities will be published when confirmed"
        emptyMessage="Shared facility records appear only after publication."
      />
    );
  } else if (first === "careers") {
    const rows = await getIirdPositions();
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/careers`,
          title: String(row.title),
          meta: [row.position_type, row.department_name, row.location].filter(Boolean).map(String).join(" · ") || null,
          summary: row.summary ? String(row.summary) : null,
        }))}
        emptyTitle="Research positions will be published when confirmed"
        emptyMessage="Positions and internships appear only after approval."
      />
    );
  } else if (first === "news-events") {
    const rows = await getIirdPosts();
    body = (
      <EntityList
        items={rows.map((row) => ({
          id: String(row.id),
          href: `${BASE}/news-events/${String(row.slug)}`,
          title: String(row.title),
          meta: [row.post_type, row.published_at ? new Date(String(row.published_at)).toISOString().slice(0, 10) : null]
            .filter(Boolean)
            .map(String)
            .join(" · ") || null,
          summary: row.summary ? String(row.summary) : null,
        }))}
        emptyTitle="News and events will be published when confirmed"
        emptyMessage="Research updates, events and conferences appear only after approval."
      />
    );
  } else if (first === "technology" && second === "transfer") {
    const [targets, transfers] = await Promise.all([getTransferRouteTargets(), getTechnologyTransfers()]);
    body = (
      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-ink">Three transfer routes</h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {targets.map((target) => (
              <li key={String(target.route)} className="rounded-lg border border-line bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-electric">{String(target.route).replace(/_/g, " ")}</p>
                <p className="mt-2 font-semibold text-ink">{String(target.target_label)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-ink">Published transfers</h2>
          <EntityList
            items={transfers.map((transfer) => ({
              id: String(transfer.id),
              href: `${BASE}/technology/transfer`,
              title: String(transfer.title),
              meta: [transfer.route, transfer.receiving_entity].filter(Boolean).map(String).join(" · ") || null,
              summary: transfer.output_summary ? String(transfer.output_summary) : null,
            }))}
            emptyTitle="No published technology transfers yet"
            emptyMessage="Transfers appear only after a different approver signs off."
          />
        </section>
      </div>
    );
  } else if (first === "lifecycle") {
    const [nodes, edges] = await Promise.all([getIirdLifecycleNodes(), getIirdLifecycleEdges()]);
    const labels = new Map(nodes.map((node) => [String(node.id), String(node.label)]));
    body = (
      <div className="space-y-8">
        <LifecycleLanes stages={nodes} />
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-ink">Transitions</h2>
          {edges.length === 0 ? (
            <p className="text-sm text-ink-muted">No published lifecycle transitions yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
                  <tr><th className="p-3">From</th><th className="p-3">To</th><th className="p-3">Label</th></tr>
                </thead>
                <tbody>
                  {edges.map((edge) => (
                    <tr key={String(edge.id)} className="border-t border-line">
                      <td className="p-3">{labels.get(String(edge.from_node_id)) ?? "Unknown"}</td>
                      <td className="p-3">{labels.get(String(edge.to_node_id)) ?? "Unknown"}</td>
                      <td className="p-3 text-ink-muted">{edge.label ? String(edge.label) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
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
    const data = await getIirdExplorerRows();
    const q = (query.q ?? "").trim().toLowerCase();
    const type = query.type ?? "all";
    const entries = [
      ...data.programs.map((row) => ({ type: "Programs", id: String(row.id), href: `${BASE}/programs/${String(row.slug)}`, title: String(row.name), meta: row.department_name ? String(row.department_name) : null, summary: summaryFor(row) })),
      ...data.projects.map((row) => ({ type: "Projects", id: String(row.id), href: `${BASE}/projects/${String(row.slug)}`, title: String(row.name), meta: row.state ? String(row.state) : null, summary: summaryFor(row) })),
      ...data.publications.map((row) => ({ type: "Publications", id: String(row.id), href: `${BASE}/publications/${String(row.slug)}`, title: String(row.title), meta: row.published_year ? String(row.published_year) : null, summary: summaryFor(row) })),
      ...data.resources.map((row) => ({ type: "Resources", id: String(row.id), href: `${BASE}/resources/${String(row.slug)}`, title: String(row.name), meta: row.resource_type ? String(row.resource_type) : null, summary: summaryFor(row) })),
      ...data.teams.map((row) => ({ type: "Teams", id: String(row.id), href: `${BASE}/teams/${String(row.slug)}`, title: String(row.name), meta: row.department_name ? String(row.department_name) : null, summary: summaryFor(row) })),
    ];
    const filtered = entries.filter((entry) => {
      if (type !== "all" && entry.type !== type) return false;
      if (!q) return true;
      return [entry.title, entry.meta, entry.summary].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
    body = (
      <div className="space-y-6">
        <form className="grid gap-3 rounded-lg border border-line bg-muted p-5 sm:grid-cols-[minmax(0,1fr)_12rem_auto]" method="get">
          <label>
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Search published research</span>
            <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm" name="q" defaultValue={query.q ?? ""} />
          </label>
          <label>
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Record type</span>
            <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm" name="type" defaultValue={type}>
              {["all", "Programs", "Projects", "Publications", "Resources", "Teams"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white" type="submit">Filter</button>
          </div>
        </form>
        <p className="text-sm text-ink-muted">{filtered.length} published record(s).</p>
        <EntityList
          items={filtered.map((entry) => ({ id: entry.id, href: entry.href, title: entry.title, meta: [entry.type, entry.meta].filter(Boolean).join(" · "), summary: entry.summary }))}
          emptyTitle="No published records match"
          emptyMessage="Adjust the search or publish a confirmed record in RMS."
        />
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

/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import type { Page, PageSection, SeoMeta } from "@innovasci/db";
import { createClient } from "@supabase/supabase-js";
import { getBranchGroups, type BranchItem } from "./branches";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any };

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
  // The branch sub-site tables are deliberately queried through a loose client:
  // they are new in this phase and the generated types are refreshed separately.
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function select(table: string, configure?: (query: any) => any): Promise<Row[]> {
  const supabase = client();
  if (!supabase) return [];
  let query = supabase.from(table).select("*");
  if (configure) query = configure(query);
  const { data, error } = await query;
  if (error) {
    console.error(`${table} read failed`, error.message);
    return [];
  }
  return (data ?? []) as Row[];
}

async function selectOne(table: string, configure?: (query: any) => any): Promise<Row | null> {
  const rows = await select(table, (query) => (configure ? configure(query) : query).limit(1));
  return rows[0] ?? null;
}

export type BranchSite = BranchItem;

export type BranchNavItem = {
  id: string;
  route: string;
  label: string;
  groupLabel: string | null;
  displayOrder: number;
};

export type BranchPageData = {
  site: BranchSite | null;
  page: Page | null;
  sections: PageSection[];
  seo: SeoMeta | null;
  nav: BranchNavItem[];
};

export async function getBranchSite(slug: string): Promise<BranchSite | null> {
  const groups = await getBranchGroups();
  return groups.flatMap((group) => group.branches).find((branch) => branch.slug === slug) ?? null;
}

export async function getBranchPageData(branchSlug: string, route: string): Promise<BranchPageData> {
  const site = await getBranchSite(branchSlug);
  if (!site) return { site: null, page: null, sections: [], seo: null, nav: [] };

  const [page, nav] = await Promise.all([
    selectOne("pages", (query) =>
      query.eq("route", route).eq("status", "published").eq("is_visible", true).is("archived_at", null),
    ),
    select("v_public_branch_nav", (query) =>
      query.eq("branch_id", site.id).order("display_order", { ascending: true }),
    ),
  ]);

  if (!page) {
    return {
      site,
      page: null,
      sections: [],
      seo: null,
      nav: nav.map((item) => ({
        id: item.id as string,
        route: item.route as string,
        label: item.label as string,
        groupLabel: (item.group_label as string | null) ?? null,
        displayOrder: (item.display_order as number) ?? 0,
      })),
    };
  }

  const [sections, seo] = await Promise.all([
    select("page_sections", (query) =>
      query
        .eq("page_id", page.id)
        .eq("status", "published")
        .is("archived_at", null)
        .order("position", { ascending: true }),
    ),
    selectOne("seo_meta", (query) =>
      query.eq("content_type", "pages").eq("content_id", page.id),
    ),
  ]);

  return {
    site,
    page: page as unknown as Page,
    sections: sections as unknown as PageSection[],
    seo: seo as unknown as SeoMeta | null,
    nav: nav.map((item) => ({
      id: item.id as string,
      route: item.route as string,
      label: item.label as string,
      groupLabel: (item.group_label as string | null) ?? null,
      displayOrder: (item.display_order as number) ?? 0,
    })),
  };
}

// IIR&D read models --------------------------------------------------------------
export const IIRD_VIEWS = {
  departments: "v_research_departments",
  laboratories: "v_research_laboratories",
  programs: "v_research_programs",
  projects: "v_research_projects",
  researchers: "v_research_researchers",
  publications: "v_research_publications",
  resources: "v_research_resources",
  technology: "v_research_technologies",
  ip: "v_research_ip",
  partnerships: "v_research_partnerships",
  teams: "v_public_research_teams",
} as const;

export type IirdView = keyof typeof IIRD_VIEWS;

export async function getIirdRows(kind: IirdView, slug?: string): Promise<Row[]> {
  return select(IIRD_VIEWS[kind], (query) => {
    let next = query.order("display_order", { ascending: true });
    if (slug) next = next.eq("slug", slug);
    return next;
  });
}

export async function getIirdAreas(departmentSlug?: string): Promise<Row[]> {
  const areas = await select("research_areas", (query) =>
    query.order("display_order", { ascending: true }),
  );
  if (!departmentSlug) return areas;
  const departments = await select("v_research_departments", (query) =>
    query.eq("slug", departmentSlug),
  );
  const departmentId = departments[0]?.id;
  return departmentId ? areas.filter((area) => area.department_id === departmentId) : [];
}

// Pharmaceuticals ----------------------------------------------------------------
export type PharmaTopic = {
  id: string;
  sectionKey: string;
  label: string;
  description: string | null;
  displayOrder: number;
};

export type PharmaAsset = {
  id: string;
  slug: string;
  name: string;
  programName: string | null;
  therapeuticArea: string | null;
  modality: string | null;
  target: string | null;
  indication: string | null;
  provenance: string | null;
  confirmedStage: string | null;
  featured: boolean;
  displayOrder: number;
};

export type PharmaProduct = {
  id: string;
  slug: string;
  name: string;
  indication: string | null;
  developmentHistory: string | null;
  commercialConfirmedAt: string | null;
  assetSlug: string | null;
  confirmedStage: string | null;
};

export async function getPharmaTopics(sectionKey?: string): Promise<PharmaTopic[]> {
  const rows = await select("v_public_pharma_topics", (query) => {
    let next = query.order("display_order", { ascending: true });
    if (sectionKey) next = next.eq("section_key", sectionKey);
    return next;
  });
  return rows.map((row) => ({
    id: row.id as string,
    sectionKey: row.section_key as string,
    label: row.label as string,
    description: (row.description as string | null) ?? null,
    displayOrder: (row.display_order as number) ?? 0,
  }));
}

export async function getPharmaAssets(): Promise<PharmaAsset[]> {
  const rows = await select("v_public_pharma_assets", (query) =>
    query.order("featured", { ascending: false }).order("display_order", { ascending: true }),
  );
  return rows.map((row) => ({
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    programName: (row.program_name as string | null) ?? null,
    therapeuticArea: (row.therapeutic_area as string | null) ?? null,
    modality: (row.modality as string | null) ?? null,
    target: (row.target as string | null) ?? null,
    indication: (row.indication as string | null) ?? null,
    provenance: (row.provenance as string | null) ?? null,
    confirmedStage: (row.confirmed_stage as string | null) ?? null,
    featured: Boolean(row.featured),
    displayOrder: (row.display_order as number) ?? 0,
  }));
}

export async function getPharmaAsset(slug: string): Promise<PharmaAsset | null> {
  const rows = await select("v_public_pharma_assets", (query) => query.eq("slug", slug).limit(1));
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    programName: (row.program_name as string | null) ?? null,
    therapeuticArea: (row.therapeutic_area as string | null) ?? null,
    modality: (row.modality as string | null) ?? null,
    target: (row.target as string | null) ?? null,
    indication: (row.indication as string | null) ?? null,
    provenance: (row.provenance as string | null) ?? null,
    confirmedStage: (row.confirmed_stage as string | null) ?? null,
    featured: Boolean(row.featured),
    displayOrder: (row.display_order as number) ?? 0,
  };
}

export async function getPharmaProducts(): Promise<PharmaProduct[]> {
  const rows = await select("v_public_pharma_products", (query) => query.order("name"));
  return rows.map((row) => ({
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    indication: (row.indication as string | null) ?? null,
    developmentHistory: (row.development_history as string | null) ?? null,
    commercialConfirmedAt: (row.commercial_confirmed_at as string | null) ?? null,
    assetSlug: (row.asset_slug as string | null) ?? null,
    confirmedStage: (row.confirmed_stage as string | null) ?? null,
  }));
}

export async function getPharmaProduct(slug: string): Promise<PharmaProduct | null> {
  const rows = await select("v_public_pharma_products", (query) => query.eq("slug", slug).limit(1));
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    indication: (row.indication as string | null) ?? null,
    developmentHistory: (row.development_history as string | null) ?? null,
    commercialConfirmedAt: (row.commercial_confirmed_at as string | null) ?? null,
    assetSlug: (row.asset_slug as string | null) ?? null,
    confirmedStage: (row.confirmed_stage as string | null) ?? null,
  };
}

export async function getPharmaLifecycle(): Promise<Row[]> {
  return select("v_public_pharma_lifecycle", (query) => query.order("position", { ascending: true }));
}

export async function getPharmaDepartments(): Promise<Row[]> {
  return select("v_public_pharma_departments", (query) => query.order("display_order", { ascending: true }));
}

// Smart Agriculture & Food Safety ------------------------------------------------
export async function getSafsTopics(sectionKey?: string): Promise<PharmaTopic[]> {
  const rows = await select("v_public_safs_topics", (query) => {
    let next = query.order("display_order", { ascending: true });
    if (sectionKey) next = next.eq("section_key", sectionKey);
    return next;
  });
  return rows.map((row) => ({
    id: row.id as string,
    sectionKey: row.section_key as string,
    label: row.label as string,
    description: (row.description as string | null) ?? null,
    displayOrder: (row.display_order as number) ?? 0,
  }));
}

export async function getSafsCategories(): Promise<Row[]> {
  return select("v_public_safs_categories", (query) => query.order("display_order", { ascending: true }));
}

export async function getSafsProducts(categorySlug?: string): Promise<Row[]> {
  return select("v_public_safs_products", (query) => {
    let next = query.order("name");
    if (categorySlug) next = next.eq("category_slug", categorySlug);
    return next;
  });
}

export async function getSafsProduct(slug: string): Promise<Row | null> {
  return selectOne("v_public_safs_products", (query) => query.eq("slug", slug));
}

export async function getSafsLifecycle(): Promise<Row[]> {
  return select("v_public_safs_lifecycle", (query) => query.order("position", { ascending: true }));
}

// AI & Scientific Technologies ---------------------------------------------------
export async function getIaistTopics(sectionKey?: string): Promise<PharmaTopic[]> {
  const rows = await select("v_public_iaist_topics", (query) => {
    let next = query.order("display_order", { ascending: true });
    if (sectionKey) next = next.eq("section_key", sectionKey);
    return next;
  });
  return rows.map((row) => ({
    id: row.id as string,
    sectionKey: row.section_key as string,
    label: row.label as string,
    description: (row.description as string | null) ?? null,
    displayOrder: (row.display_order as number) ?? 0,
  }));
}

export async function getIaistLines(): Promise<Row[]> {
  return select("v_public_iaist_lines", (query) => query.order("display_order", { ascending: true }));
}

export async function getIaistLine(slug: string): Promise<Row | null> {
  return selectOne("v_public_iaist_lines", (query) => query.eq("slug", slug));
}

export async function getIaistProducts(lineSlug?: string): Promise<Row[]> {
  return select("v_public_iaist_products", (query) => {
    let next = query.order("name");
    if (lineSlug) next = next.eq("line_slug", lineSlug);
    return next;
  });
}

export async function getIaistProduct(lineSlug: string, productSlug: string): Promise<Row | null> {
  return selectOne("v_public_iaist_products", (query) =>
    query.eq("line_slug", lineSlug).eq("slug", productSlug),
  );
}

export async function getIaistLifecycle(lineSlug?: string): Promise<Row[]> {
  return select("v_public_iaist_lifecycle", (query) => {
    let next = query.order("position", { ascending: true });
    if (lineSlug) next = next.eq("line_slug", lineSlug);
    return next;
  });
}

export async function getIaistOrgUnits(): Promise<Row[]> {
  return select("v_public_iaist_org_units", (query) => query.order("display_order", { ascending: true }));
}


export type BranchSitemapRow = {
  url: string;
  lastModified: string;
  changeFrequency: "weekly";
  priority: number;
};

const BRANCH_PREFIXES = [
  "/pharmaceuticals",
  "/technology/smart-agriculture-food-safety",
  "/technology/ai-scientific-technologies",
  "/research/iird",
];

export async function getBranchSitemapRows(): Promise<BranchSitemapRow[]> {
  const now = new Date().toISOString();
  const pages = await select("pages", (query) =>
    query.eq("status", "published").eq("is_visible", true).is("archived_at", null),
  );
  const rows: BranchSitemapRow[] = pages
    .filter((page) => BRANCH_PREFIXES.some((prefix) => String(page.route) === prefix || String(page.route).startsWith(`${prefix}/`)))
    .map((page) => ({
      url: String(page.route),
      lastModified: (page.updated_at as string | null) ?? now,
      changeFrequency: "weekly",
      priority: String(page.route).split("/").filter(Boolean).length <= 2 ? 0.7 : 0.6,
    }));

  const [assets, pharmaProducts, categories, safsProducts, lines, iaistProducts, posts] = await Promise.all([
    select("v_public_pharma_assets"),
    select("v_public_pharma_products"),
    select("v_public_safs_categories"),
    select("v_public_safs_products"),
    select("v_public_iaist_lines"),
    select("v_public_iaist_products"),
    select("v_public_iird_posts"),
  ]);
  rows.push(
    ...assets.map((row) => ({
      url: `/pharmaceuticals/pipeline/${String(row.slug)}`,
      lastModified: (row.updated_at as string | null) ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...pharmaProducts.map((row) => ({
      url: `/pharmaceuticals/products/${String(row.slug)}`,
      lastModified: (row.updated_at as string | null) ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...categories.map((row) => ({
      url: `/technology/smart-agriculture-food-safety/portfolio/${String(row.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...safsProducts.map((row) => ({
      url: `/technology/smart-agriculture-food-safety/products/${String(row.slug)}`,
      lastModified: (row.updated_at as string | null) ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...lines.map((row) => ({
      url: `/technology/ai-scientific-technologies/products/${String(row.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...iaistProducts.map((row) => ({
      url: `/technology/ai-scientific-technologies/products/${String(row.line_slug)}/${String(row.slug)}`,
      lastModified: (row.updated_at as string | null) ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...posts.map((row) => ({
      url: `/research/iird/news-events/${String(row.slug)}`,
      lastModified: (row.updated_at as string | null) ?? now,
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  );

  for (const [kind, base] of Object.entries({
    departments: "/research/iird/departments",
    laboratories: "/research/iird/laboratories",
    programs: "/research/iird/programs",
    projects: "/research/iird/projects",
    researchers: "/research/iird/researchers",
    publications: "/research/iird/publications",
    resources: "/research/iird/resources",
    technology: "/research/iird/technology",
    ip: "/research/iird/ip",
    partnerships: "/research/iird/partnerships",
    teams: "/research/iird/teams",
  }) as Array<[IirdView, string]>) {
    const records = await getIirdRows(kind);
    rows.push(
      ...records.map((row) => ({
        url: `${base}/${String(row.slug)}`,
        lastModified: (row.updated_at as string | null) ?? now,
        changeFrequency: "weekly" as const,
        priority: 0.4,
      })),
    );
  }

  return rows;
}

export async function getIirdArea(slug: string): Promise<Record<string, unknown> | null> {
  const rows = await select("research_areas", (query) =>
    query.eq("slug", slug).eq("status", "published").is("archived_at", null),
  );
  const area = rows[0];
  if (!area) return null;
  const departments = await select("departments", (query) => query.eq("id", area.department_id));
  return { ...area, department_name: departments[0]?.name ?? null };
}


// IIR&D structured records -------------------------------------------------------
export async function getIirdTeams(): Promise<Row[]> {
  return select("v_public_research_teams", (query) => query.order("display_order", { ascending: true }));
}

export async function getIirdTeam(slug: string): Promise<Row | null> {
  return selectOne("v_public_research_teams", (query) => query.eq("slug", slug));
}

export async function getIirdTeamMembers(teamId: string): Promise<Row[]> {
  return select("v_public_research_team_members", (query) =>
    query.eq("team_id", teamId).order("researcher_name", { ascending: true }),
  );
}

export async function getIirdPosts(): Promise<Row[]> {
  return select("v_public_iird_posts", (query) =>
    query.order("published_at", { ascending: false, nullsFirst: false }).order("display_order", { ascending: true }),
  );
}

export async function getIirdPost(slug: string): Promise<Row | null> {
  return selectOne("v_public_iird_posts", (query) => query.eq("slug", slug));
}

export async function getIirdPositions(): Promise<Row[]> {
  return select("v_public_iird_positions", (query) => query.order("display_order", { ascending: true }));
}

export async function getSharedFacilities(): Promise<Row[]> {
  return select("v_public_shared_facilities", (query) => query.order("display_order", { ascending: true }));
}

export async function getTechnologyTransfers(): Promise<Row[]> {
  return select("v_public_technology_transfers", (query) => query.order("display_order", { ascending: true }));
}

export async function getIirdLifecycleNodes(): Promise<Row[]> {
  return select("v_public_lifecycle_nodes", (query) => query.order("position", { ascending: true }));
}

export async function getIirdLifecycleEdges(): Promise<Row[]> {
  return select("v_public_lifecycle_edges");
}

export async function getPharmaPartnerships(): Promise<Row[]> {
  return select("v_public_pharma_partnerships", (query) => query.order("partner_name"));
}

export async function getPharmaMilestones(assetId: string): Promise<Row[]> {
  return select("v_public_pharma_milestones", (query) =>
    query.eq("asset_id", assetId).order("milestone_date", { ascending: true, nullsFirst: false }),
  );
}

export async function getSafsHandoffs(): Promise<Row[]> {
  return select("v_public_safs_handoffs", (query) => query.order("approved_at", { ascending: false }));
}

export async function getIaistHandoffs(): Promise<Row[]> {
  return select("v_public_iaist_handoffs", (query) => query.order("updated_at", { ascending: false }));
}

export async function getIirdExplorerRows(): Promise<{
  programs: Row[];
  projects: Row[];
  publications: Row[];
  resources: Row[];
  teams: Row[];
}> {
  const [programs, projects, publications, resources, teams] = await Promise.all([
    getIirdRows("programs"),
    getIirdRows("projects"),
    getIirdRows("publications"),
    getIirdRows("resources"),
    getIirdTeams(),
  ]);
  return { programs, projects, publications, resources, teams };
}

export async function getTransferRouteTargets(): Promise<Row[]> {
  return select("transfer_route_targets", (query) => query.eq("is_active", true).order("route"));
}

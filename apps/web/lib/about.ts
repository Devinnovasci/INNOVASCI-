/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { getBranchGroups, type BranchGroup } from "./branches";
import { getPlatformMenu, type MenuCategory } from "./data";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any };

/**
 * Ceiling on how long an About page can stay stale. Publishing invalidates the
 * `about` tag immediately; this window only bounds the damage when an
 * invalidation never arrives, so it is kept short.
 */
const ABOUT_CACHE_SECONDS = 60;

export const ABOUT_LOCKED_SECTIONS = [
  "hero",
  "company_intro",
  "mission",
  "vision",
  "values_grid",
  "story_timeline",
  "what_we_build",
  "scientific_ecosystem",
  "organization_tree",
  "people_grid",
  "research_teaser",
  "technology_teaser",
  "global_presence",
  "partnerships_teaser",
  "impact_metrics",
  "milestones",
  "latest_news",
  "cta",
] as const;

export const ABOUT_SECTION_TYPES = [
  ...ABOUT_LOCKED_SECTIONS,
  "rich_text",
  "platform_grid",
  "technology_grid",
  "statistics",
  "map",
  "logo_wall",
  "partner_grid",
  "image_text",
  "video",
  "custom_embed",
] as const;

export type AboutSectionType = (typeof ABOUT_SECTION_TYPES)[number];

export const ABOUT_SECTION_TITLES: Record<string, string> = {
  hero: "About InnovaSci",
  company_intro: "Company profile",
  rich_text: "Overview",
  mission: "Mission",
  vision: "Vision",
  values_grid: "Values",
  story_timeline: "Our story",
  what_we_build: "What we build",
  scientific_ecosystem: "Scientific ecosystem",
  organization_tree: "Organization",
  people_grid: "People",
  research_teaser: "Research",
  technology_teaser: "Technology",
  global_presence: "Global presence",
  partnerships_teaser: "Collaborations & partnerships",
  impact_metrics: "Impact",
  milestones: "Milestones",
  latest_news: "Latest news",
  cta: "Work with InnovaSci",
  platform_grid: "Platforms",
  technology_grid: "Technology",
  statistics: "Statistics",
  map: "Map",
  logo_wall: "Partners",
  partner_grid: "Partners",
  image_text: "Overview",
  video: "Video",
  custom_embed: "Embedded content",
};

export const ABOUT_SUBPAGES = {
  mission: { title: "Mission & Vision", sections: ["mission", "vision"] },
  story: { title: "Our Story", sections: ["story_timeline"] },
  values: { title: "Values", sections: ["values_grid"] },
  organization: { title: "Organization", sections: ["organization_tree"] },
  leadership: { title: "Leadership", sections: ["people_grid"], peopleGroups: ["leadership", "scientific_leadership", "engineering_leadership", "operations", "advisory_board"] },
  team: { title: "Team", sections: ["people_grid"], peopleGroups: ["research_team"] },
  science: { title: "Our Science", sections: ["scientific_ecosystem", "what_we_build"] },
  presence: { title: "Global Presence", sections: ["global_presence"] },
  impact: { title: "Impact", sections: ["impact_metrics", "milestones"] },
} as const;

export type AboutSubpageKey = keyof typeof ABOUT_SUBPAGES;

export function isAboutSubpage(slug: string): slug is AboutSubpageKey {
  return Object.prototype.hasOwnProperty.call(ABOUT_SUBPAGES, slug);
}

export type AboutSection = {
  id: string;
  section_type: AboutSectionType;
  title: string | null;
  subtitle: string | null;
  content: Record<string, unknown>;
  display_order: number;
  is_visible: boolean;
  is_featured: boolean;
  audience: "public" | "authenticated_preview";
  publish_at: string | null;
  unpublish_at: string | null;
  status: string;
  version: number;
};

export type AboutValue = {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  display_order: number;
};

export type AboutMilestone = {
  id: string;
  kind: "story" | "milestone";
  stage_label: string | null;
  event_date: string | null;
  date_precision: string | null;
  title: string;
  description: string | null;
  display_order: number;
};

export type AboutPersonLink = { label: string; url: string };

export type AboutPerson = {
  id: string;
  slug: string;
  full_name: string;
  position_title: string | null;
  department_id: string | null;
  branch_id: string | null;
  short_bio: string | null;
  expertise: string[];
  research_interests: string[];
  links: AboutPersonLink[];
  consent_confirmed: boolean;
};

export type AboutLeadership = {
  id: string;
  person_id: string;
  group_key: string;
  display_order: number;
};

export type AboutPresence = {
  id: string;
  category: string;
  name: string;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  officially_confirmed: boolean;
  display_order: number;
};

export type AboutImpactMetric = {
  id: string;
  category: string;
  label: string;
  value_numeric: number | null;
  value_text: string | null;
  unit: string | null;
  as_of: string;
  source_note: string;
  display_order: number;
};

export type AboutMenuGroup = {
  label: string;
  items: Array<{ id: string; label: string; route: string; displayOrder: number }>;
};

export type AboutPlatformRelationship = {
  id: string;
  from_platform_id: string;
  to_platform_id: string;
  kind: string;
  label: string | null;
};

export type AboutNewsItem = {
  id: string;
  title: string;
  slug: string;
  content_type: string;
  excerpt: string | null;
  published_at: string | null;
};

export type AboutData = {
  page: Row | null;
  seo: Row | null;
  sections: AboutSection[];
  values: AboutValue[];
  milestones: AboutMilestone[];
  people: AboutPerson[];
  leadership: AboutLeadership[];
  presence: AboutPresence[];
  metrics: AboutImpactMetric[];
  branches: BranchGroup[];
  platformMenu: MenuCategory[];
  relationships: AboutPlatformRelationship[];
  researchDepartments: Row[];
  researchProjects: Row[];
  news: AboutNewsItem[];
  ogImageUrl: string | null;
};

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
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

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function links(value: unknown): AboutPersonLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const record = entry as Record<string, unknown>;
    if (typeof record.url !== "string" || !record.url.startsWith("https://")) return [];
    return [{ label: typeof record.label === "string" ? record.label : record.url, url: record.url }];
  });
}

function section(row: Row): AboutSection {
  return {
    id: String(row.id),
    section_type: row.section_type as AboutSectionType,
    title: (row.title as string | null) ?? null,
    subtitle: (row.subtitle as string | null) ?? null,
    content: row.content && typeof row.content === "object" && !Array.isArray(row.content)
      ? (row.content as Record<string, unknown>)
      : {},
    display_order: Number(row.display_order ?? 0),
    is_visible: Boolean(row.is_visible),
    is_featured: Boolean(row.is_featured),
    audience: (row.audience as "public" | "authenticated_preview") ?? "public",
    publish_at: (row.publish_at as string | null) ?? null,
    unpublish_at: (row.unpublish_at as string | null) ?? null,
    status: String(row.status ?? "draft"),
    version: Number(row.version ?? 1),
  };
}

function person(row: Row): AboutPerson {
  return {
    id: String(row.id),
    slug: String(row.slug),
    full_name: String(row.full_name),
    position_title: (row.position_title as string | null) ?? null,
    department_id: (row.department_id as string | null) ?? null,
    branch_id: (row.branch_id as string | null) ?? null,
    short_bio: (row.short_bio as string | null) ?? null,
    expertise: strings(row.expertise),
    research_interests: strings(row.research_interests),
    links: links(row.links),
    consent_confirmed: Boolean(row.consent_confirmed),
  };
}

async function fetchAboutData(): Promise<AboutData> {
  const empty: AboutData = {
    page: null,
    seo: null,
    sections: [],
    values: [],
    milestones: [],
    people: [],
    leadership: [],
    presence: [],
    metrics: [],
    branches: [],
    platformMenu: [],
    relationships: [],
    researchDepartments: [],
    researchProjects: [],
    news: [],
    ogImageUrl: null,
  };

  const supabase = client();
  if (!supabase) return empty;

  const [branches, platformMenu, page] = await Promise.all([
    getBranchGroups(),
    getPlatformMenu(),
    selectOne("pages", (query) =>
      query.eq("slug", "about").eq("status", "published").eq("is_visible", true).is("archived_at", null),
    ),
  ]);

  if (!page) return { ...empty, branches, platformMenu };

  const [
    sectionRows,
    valueRows,
    milestoneRows,
    peopleRows,
    leadershipRows,
    presenceRows,
    metricRows,
    relationshipRows,
    researchDepartments,
    researchProjects,
    newsRows,
    seo,
  ] = await Promise.all([
    select("about_sections", (query) =>
      query
        .eq("page_id", page.id)
        .eq("status", "published")
        .eq("is_visible", true)
        .eq("audience", "public")
        .is("archived_at", null)
        .order("display_order", { ascending: true }),
    ),
    select("about_values", (query) =>
      query.eq("status", "published").eq("is_visible", true).is("archived_at", null).order("display_order", { ascending: true }),
    ),
    select("about_milestones", (query) =>
      query
        .eq("status", "published")
        .eq("is_visible", true)
        .is("archived_at", null)
        .order("event_date", { ascending: true, nullsFirst: false })
        .order("display_order", { ascending: true }),
    ),
    select("about_people", (query) =>
      query
        .eq("status", "published")
        .eq("consent_confirmed", true)
        .is("archived_at", null)
        .order("full_name", { ascending: true }),
    ),
    select("about_leadership", (query) =>
      query.eq("is_visible", true).order("display_order", { ascending: true }),
    ),
    select("about_presence", (query) =>
      query
        .eq("status", "published")
        .eq("officially_confirmed", true)
        .is("archived_at", null)
        .order("display_order", { ascending: true }),
    ),
    select("about_impact_metrics", (query) =>
      query.eq("status", "published").is("archived_at", null).order("display_order", { ascending: true }),
    ),
    select("platform_relationships", (query) =>
      query.eq("status", "published").order("display_order", { ascending: true }),
    ),
    select("v_research_departments", (query) => query.order("display_order", { ascending: true })),
    select("v_research_projects", (query) => query.order("display_order", { ascending: true }).limit(12)),
    select("content_items", (query) =>
      query
        .eq("status", "published")
        .is("archived_at", null)
        .lte("published_at", new Date().toISOString())
        .order("published_at", { ascending: false })
        .limit(4),
    ),
    selectOne("seo_meta", (query) => query.eq("content_type", "about").eq("content_id", page.id)),
  ]);

  let ogImageUrl: string | null = null;
  const ogImageId = seo?.og_image_id;
  const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (typeof ogImageId === "string" && supabaseBase) {
    const asset = await selectOne("media_assets", (query) => query.eq("id", ogImageId));
    if (asset && typeof asset.bucket === "string" && typeof asset.path === "string") {
      ogImageUrl = `${supabaseBase.replace(/\/$/, "")}/storage/v1/object/public/${asset.bucket}/${asset.path}`;
    }
  }

  return {
    page,
    seo,
    ogImageUrl,
    sections: sectionRows.map(section),
    values: valueRows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      description: (row.description as string | null) ?? null,
      icon: (row.icon as string | null) ?? null,
      display_order: Number(row.display_order ?? 0),
    })),
    milestones: milestoneRows.map((row) => ({
      id: String(row.id),
      kind: row.kind as "story" | "milestone",
      stage_label: (row.stage_label as string | null) ?? null,
      event_date: (row.event_date as string | null) ?? null,
      date_precision: (row.date_precision as string | null) ?? null,
      title: String(row.title),
      description: (row.description as string | null) ?? null,
      display_order: Number(row.display_order ?? 0),
    })),
    people: peopleRows.map(person),
    leadership: leadershipRows.map((row) => ({
      id: String(row.id),
      person_id: String(row.person_id),
      group_key: String(row.group_key),
      display_order: Number(row.display_order ?? 0),
    })),
    presence: presenceRows.map((row) => ({
      id: String(row.id),
      category: String(row.category),
      name: String(row.name),
      city: (row.city as string | null) ?? null,
      country: (row.country as string | null) ?? null,
      lat: row.lat === null || row.lat === undefined ? null : Number(row.lat),
      lng: row.lng === null || row.lng === undefined ? null : Number(row.lng),
      officially_confirmed: Boolean(row.officially_confirmed),
      display_order: Number(row.display_order ?? 0),
    })),
    metrics: metricRows.map((row) => ({
      id: String(row.id),
      category: String(row.category),
      label: String(row.label),
      value_numeric: row.value_numeric === null || row.value_numeric === undefined ? null : Number(row.value_numeric),
      value_text: (row.value_text as string | null) ?? null,
      unit: (row.unit as string | null) ?? null,
      as_of: String(row.as_of),
      source_note: String(row.source_note),
      display_order: Number(row.display_order ?? 0),
    })),
    branches,
    platformMenu,
    relationships: relationshipRows.map((row) => ({
      id: String(row.id),
      from_platform_id: String(row.from_platform_id),
      to_platform_id: String(row.to_platform_id),
      kind: String(row.kind),
      label: (row.label as string | null) ?? null,
    })),
    researchDepartments,
    researchProjects,
    news: newsRows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      slug: String(row.slug),
      content_type: String(row.content_type),
      excerpt: (row.excerpt as string | null) ?? null,
      published_at: (row.published_at as string | null) ?? null,
    })),
  };
}

export const getAboutData = unstable_cache(fetchAboutData, ["about-page"], {
  revalidate: ABOUT_CACHE_SECONDS,
  tags: ["about", "nav", "branches", "platforms", "research", "media"],
});

async function fetchAboutMenu(): Promise<AboutMenuGroup[]> {
  const rows = await select("about_menu_items", (query) =>
    query.eq("is_visible", true).order("group_order", { ascending: true }).order("display_order", { ascending: true }),
  );
  const groups = new Map<string, AboutMenuGroup>();
  for (const row of rows) {
    const label = String(row.group_label);
    const group = groups.get(label) ?? { label, items: [] };
    group.items.push({
      id: String(row.id),
      label: String(row.label),
      route: String(row.route),
      displayOrder: Number(row.display_order ?? 0),
    });
    groups.set(label, group);
  }
  return [...groups.values()];
}

export const getAboutMenu = unstable_cache(fetchAboutMenu, ["about-menu"], {
  revalidate: ABOUT_CACHE_SECONDS,
  tags: ["about", "nav"],
});

export async function getAboutSitemapRows(): Promise<
  Array<{ url: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }>
> {
  const page = await selectOne("pages", (query) =>
    query.eq("slug", "about").eq("status", "published").eq("is_visible", true).is("archived_at", null),
  );
  if (!page) return [];
  const lastModified = new Date().toISOString();
  return [
    { url: "/about", lastModified, changeFrequency: "monthly", priority: 0.8 },
    ...Object.keys(ABOUT_SUBPAGES).map((slug) => ({
      url: `/about/${slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export function sectionForType(data: AboutData, type: AboutSectionType): AboutSection | undefined {
  return data.sections.find((item) => item.section_type === type);
}

export function peopleForGroups(data: AboutData, groups: readonly string[]): AboutPerson[] {
  const allowed = new Set(groups);
  const order = new Map<string, number>();
  for (const row of data.leadership) {
    if (allowed.has(row.group_key)) order.set(row.person_id, row.display_order);
  }
  return data.people
    .filter((item) => order.has(item.id))
    .sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0) || left.full_name.localeCompare(right.full_name));
}

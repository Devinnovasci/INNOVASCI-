/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { unstable_cache } from "next/cache";
import { createPublicClient, type Page, type SeoMeta } from "@innovasci/db";
import { getAboutData } from "./about";
import { getBranchGroups } from "./branches";
import { getCareerCounts } from "./careers";
import { getFeaturedCollaborations } from "./collaborations";
import { getContactPage } from "./contact";
import { getPlatformMenu, getPipelineLanding } from "./data";
import { getInvestorLanding } from "./investors";
import { getResearchLanding } from "./research";
import { NAV_ITEMS, type NavItem } from "./site";

export const HOME_SECTION_ORDER = [
  "hero",
  "about_teaser",
  "ecosystem",
  "platforms_teaser",
  "pipelines_teaser",
  "branches_teaser",
  "research_teaser",
  "benchmarks_teaser",
  "media_teaser",
  "collaborations_teaser",
  "investors_teaser",
  "careers_teaser",
  "contact_cta",
] as const;

export type HomeSectionType = (typeof HOME_SECTION_ORDER)[number];

export type HomeSection = {
  id: string;
  type: HomeSectionType;
  position: number;
  data: Record<string, unknown>;
};

export type FooterLink = {
  id: string;
  label: string;
  href: string;
  position: number;
};

export type FooterGroup = {
  id: string;
  title: string;
  position: number;
  links: FooterLink[];
};

export type FooterData = {
  groups: FooterGroup[];
  categories: Array<{ id: string; name: string; slug: string }>;
};

export type HomeData = {
  page: Page | null;
  seo: SeoMeta | null;
  sections: HomeSection[];
  nav: NavItem[];
  footer: FooterData;
  logoUrl: string | null;
  ogImageUrl: string | null;
  about: any;
  branches: any;
  platforms: any;
  pipelines: any;
  research: any;
  benchmarks: any;
  media: any;
  collaborations: any;
  investors: any;
  careers: any;
  contact: any;
};

type LooseClient = { from: (table: string) => any; rpc: (fn: string, args?: any) => any };

function client(): LooseClient | null {
  const supabase = createPublicClient();
  return supabase ? (supabase as unknown as LooseClient) : null;
}

function menuSource(source: string, route: string): NavItem["megaMenu"] {
  if (source === "about" || source === "platforms" || source === "pipelines" || source === "branches") {
    return source;
  }
  if (route === "/media-insights") return "media";
  if (route === "/benchmarks") return "benchmarks";
  return undefined;
}

function fallbackNav(): NavItem[] {
  return NAV_ITEMS.map((item) => ({ ...item }));
}

async function fetchNav(): Promise<NavItem[]> {
  const supabase = client();
  if (!supabase) return fallbackNav();
  const { data, error } = await supabase.from("nav_items").select("*").order("position");
  if (error || !data?.length) {
    if (error) console.error("nav_items read failed", error.message);
    return fallbackNav();
  }
  return data
    .filter((row: any) => row.status === "published" && row.is_visible)
    .sort((left: any, right: any) => Number(left.position) - Number(right.position))
    .map((row: any) => ({
      label: String(row.label),
      href: String(row.route),
      megaMenu: menuSource(String(row.menu_source), String(row.route)),
    }));
}

export const getNavItems = unstable_cache(fetchNav, ["home-nav"], {
  revalidate: 300,
  tags: ["home", "nav"],
});

async function fetchFooter(): Promise<FooterData> {
  const supabase = client();
  if (!supabase) return { groups: [], categories: [] };
  const [groupsResult, linksResult, categoryResult, platformResult, branchResult, pipelineResult] =
    await Promise.all([
      supabase.from("footer_groups").select("*").eq("status", "published").eq("is_visible", true).order("position"),
      supabase.from("footer_links").select("*").eq("is_visible", true).order("position"),
      supabase.from("platform_categories").select("id,name,slug,display_order").eq("status", "published").order("display_order"),
      supabase.from("platforms").select("id,name,slug").eq("status", "published").is("archived_at", null),
      supabase.from("v_public_branches").select("id,name,slug,internal_route"),
      supabase.from("v_public_pipelines").select("id,name,slug,platform_slug"),
    ]);

  const platforms = new Map<string, string>(
    (platformResult.data ?? []).map((row: any) => [String(row.id), `/platforms/${row.slug}`]),
  );
  const branches = new Map<string, string>(
    (branchResult.data ?? []).map((row: any) => [String(row.id), String(row.internal_route ?? "/branches")]),
  );
  const pipelines = new Map<string, string>(
    (pipelineResult.data ?? []).map((row: any) => [
      String(row.id),
      `/pipelines/${row.platform_slug}${row.slug ? `/${row.slug}` : ""}`,
    ]),
  );
  const refRoute = (row: any): string => {
    if (row.route) return String(row.route);
    if (!row.ref_id) return "/";
    if (row.ref_table === "platforms") return platforms.get(String(row.ref_id)) ?? "/platforms";
    if (row.ref_table === "branches") return branches.get(String(row.ref_id)) ?? "/branches";
    if (row.ref_table === "pipelines") return pipelines.get(String(row.ref_id)) ?? "/pipelines";
    return "/";
  };

  const linksByGroup = new Map<string, FooterLink[]>();
  for (const row of linksResult.data ?? []) {
    const groupId = String(row.group_id);
    const list = linksByGroup.get(groupId) ?? [];
    list.push({
      id: String(row.id),
      label: String(row.label),
      href: refRoute(row),
      position: Number(row.position ?? 0),
    });
    linksByGroup.set(groupId, list);
  }

  return {
    groups: (groupsResult.data ?? []).map((row: any) => ({
      id: String(row.id),
      title: String(row.title),
      position: Number(row.position ?? 0),
      links: (linksByGroup.get(String(row.id)) ?? []).sort((left, right) => left.position - right.position),
    })),
    categories: (categoryResult.data ?? []).map((row: any) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
    })),
  };
}

export const getFooterData = unstable_cache(fetchFooter, ["home-footer"], {
  revalidate: 300,
  tags: ["home", "nav", "footer"],
});

function sectionFrom(row: any): HomeSection | null {
  const type = String(row.type);
  if (!(HOME_SECTION_ORDER as readonly string[]).includes(type)) return null;
  return {
    id: String(row.id),
    type: type as HomeSectionType,
    position: Number(row.position ?? 0),
    data: row.data && typeof row.data === "object" && !Array.isArray(row.data) ? row.data : {},
  };
}

async function fetchHome(): Promise<HomeData> {
  const supabase = client();
  const empty: HomeData = {
    page: null,
    seo: null,
    sections: [],
    nav: fallbackNav(),
    footer: { groups: [], categories: [] },
    logoUrl: null,
    ogImageUrl: null,
    about: null,
    branches: [],
    platforms: [],
    pipelines: null,
    research: null,
    benchmarks: null,
    media: [],
    collaborations: null,
    investors: null,
    careers: null,
    contact: null,
  };
  if (!supabase) return empty;

  const [pageResult, sectionResult, teaserResult, nav, footer] = await Promise.all([
    supabase.from("pages").select("*").eq("slug", "home").maybeSingle(),
    supabase.from("page_sections").select("*").order("position"),
    supabase.from("home_teasers").select("*").eq("status", "published"),
    getNavItems(),
    getFooterData(),
  ]);

  const page = pageResult.data ?? null;
  const logoResult = await supabase
    .from("media_assets")
    .select("bucket,path")
    .eq("bucket", "public-media")
    .eq("status", "published")
    .eq("is_public", true)
    .ilike("path", "%logo%")
    .limit(1);
  const logoRow = logoResult.data?.[0];
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const logoUrl = logoRow && base
    ? `${base.replace(/\/$/, "")}/storage/v1/object/public/${logoRow.bucket}/${logoRow.path}`
    : null;
  const seoResult = page
    ? await supabase.from("seo_meta").select("*").eq("content_type", "pages").eq("content_id", page.id).maybeSingle()
    : { data: null };
  const ogImageId = seoResult.data?.og_image_id;
  const ogImageResult = ogImageId
    ? await supabase.from("media_assets").select("bucket,path").eq("id", ogImageId).maybeSingle()
    : { data: null };
  const ogImageRow = ogImageResult.data;
  const ogImageUrl = ogImageRow && base
    ? `${base.replace(/\/$/, "")}/storage/v1/object/public/${ogImageRow.bucket}/${ogImageRow.path}`
    : null;
  const sections = page
    ? (sectionResult.data ?? [])
        .filter((row: any) => row.page_id === page.id && row.status === "published" && !row.archived_at)
        .map(sectionFrom)
        .filter((row: HomeSection | null): row is HomeSection => Boolean(row))
    : [];
  const teasers = new Map<string, any>(
    (teaserResult.data ?? []).map((row: any) => [String(row.section_type), row]),
  );
  const featuredResult = await supabase
    .from("home_featured_items")
    .select("teaser_id,content_type,content_id,position")
    .order("position");
  const featuredByTeaser = new Map<string, string[]>();
  for (const item of featuredResult.data ?? []) {
    const list = featuredByTeaser.get(String(item.teaser_id)) ?? [];
    list.push(String(item.content_id));
    featuredByTeaser.set(String(item.teaser_id), list);
  }

  const sources = await Promise.allSettled([
    getAboutData(),
    getBranchGroups(),
    getPlatformMenu(),
    getPipelineLanding(),
    getResearchLanding(),
    (async () => {
      const { data, error } = await supabase.rpc("public_featured_benchmarks", { p_limit: 6 });
      if (error) throw error;
      return data ?? [];
    })(),
    (async () => {
      const { data, error } = await supabase.rpc("public_latest_media", { p_limit: 6 });
      if (error) throw error;
      return data ?? [];
    })(),
    (async () => {
      const [featured, count] = await Promise.all([
        getFeaturedCollaborations(6),
        supabase.rpc("public_collaboration_partner_count"),
      ]);
      if (count.error) throw count.error;
      return { featured, partnerCount: Number(count.data ?? 0) };
    })(),
    (async () => {
      const [announcement, landing] = await Promise.all([
        supabase.rpc("public_latest_announcement"),
        getInvestorLanding(),
      ]);
      if (announcement.error) throw announcement.error;
      return { announcement: (announcement.data ?? [])[0] ?? null, landing };
    })(),
    getCareerCounts(),
    getContactPage(),
  ]);
  const value = (index: number, fallback: any) =>
    sources[index]?.status === "fulfilled" ? (sources[index] as PromiseFulfilledResult<any>).value : fallback;

  const mergedSections = sections.map((section: HomeSection) => {
    const teaser = teasers.get(section.type);
    if (!teaser) return section;
    const data: Record<string, unknown> = { ...section.data };
    if (teaser.headline) data.heading = teaser.headline;
    if (teaser.subheadline) data.body = teaser.subheadline;
    if (teaser.cta_label) data.cta_label = teaser.cta_label;
    if (teaser.cta_route) data.cta_href = teaser.cta_route;
    data.item_limit = teaser.item_limit;
    data.selection_mode = teaser.selection_mode;
    const featuredIds = featuredByTeaser.get(String(teaser.id)) ?? [];
    if (featuredIds.length > 0) data.featured_ids = featuredIds;
    return { ...section, data };
  });

  return {
    ...empty,
    page,
    seo: seoResult.data ?? null,
    sections: mergedSections,
    nav,
    footer,
    logoUrl,
    ogImageUrl,
    about: value(0, null),
    branches: value(1, []),
    platforms: value(2, []),
    pipelines: value(3, null),
    research: value(4, null),
    benchmarks: value(5, null),
    media: value(6, []),
    collaborations: value(7, null),
    investors: value(8, null),
    careers: value(9, null),
    contact: value(10, null),
  };
}

export const getHomeData = unstable_cache(fetchHome, ["home-page"], {
  revalidate: 300,
  tags: [
    "home", "nav", "footer", "about", "branches", "platforms", "pipelines", "research",
    "benchmarks", "media", "collaborations", "investors", "careers", "contact",
  ],
});

export function sectionText(data: Record<string, unknown> | undefined, key: string): string {
  const value = data?.[key];
  return typeof value === "string" ? value.trim() : "";
}

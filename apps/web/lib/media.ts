import "server-only";

import { unstable_cache } from "next/cache";
import {
  createPublicClient,
  type Author,
  type Branch,
  type ContentCategory,
  type MediaContent,
  type MediaCoverage,
  type MediaEvent,
  type MediaPublication,
  type MediaRelation,
  type MediaSearchResult,
  type Page,
  type PageSection,
  type Pipeline,
  type Platform,
  type ResearchProgram,
  type SeoMeta,
} from "@innovasci/db";
import { CACHE_SECONDS } from "./data";

export const MEDIA_BASE = "/media-insights";

export const MEDIA_CONTENT_TYPES = [
  "news",
  "press_release",
  "insight",
  "blog",
  "media_coverage",
  "event",
  "platform_update",
  "pipeline_update",
  "press_resource",
  "media_asset",
] as const;

export type MediaContentType = (typeof MEDIA_CONTENT_TYPES)[number];

export const MEDIA_CONTENT_TYPE_LABELS: Record<string, string> = {
  news: "News",
  press_release: "Press release",
  insight: "Insight",
  blog: "Blog",
  media_coverage: "Media coverage",
  event: "Event",
  platform_update: "Platform update",
  pipeline_update: "Pipeline update",
  press_resource: "Press resource",
  media_asset: "Brand asset",
  publication: "Publication",
};

export const COVERAGE_TYPE_LABELS: Record<string, string> = {
  news: "News",
  interview: "Interview",
  podcast: "Podcast",
  television: "Television",
  magazine: "Magazine",
  scientific_media: "Scientific media",
  technology_media: "Technology media",
  business_media: "Business media",
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  conference: "Conference",
  symposium: "Symposium",
  webinar: "Webinar",
  workshop: "Workshop",
  seminar: "Seminar",
  lecture: "Lecture",
  exhibition: "Exhibition",
  demo_day: "Demo Day",
  research_talk: "Research Talk",
  industry_event: "Industry Event",
};

export type MediaFilters = {
  q: string;
  type: string;
  domain: string;
  platform: string;
  branch: string;
  program: string;
  pipeline: string;
  author: string;
  year: string;
  topic: string;
  eventStatus: string;
  category: string;
};

export type MediaCardItem = {
  id: string;
  kind: "content" | "publication";
  contentType: string;
  title: string;
  slug: string;
  excerpt: string | null;
  publishedAt: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  thumbnailUrl: string | null;
  thumbnailAlt: string | null;
  route: string;
  source: string | null;
  publicationName: string | null;
  externalUrl: string | null;
  featured: boolean;
  authors: Array<{ id: string; name: string; role?: string | null }>;
};

export type MediaContentDetail = {
  content: MediaContent;
  coverage: MediaCoverage | null;
  event: MediaEvent | null;
  relations: MediaRelation[];
  seo: SeoMeta | null;
};

export type MediaPublicationDetail = {
  publication: MediaPublication;
  relatedAssets: Array<{ id: string; url: string; alt: string | null; fileName: string | null }>;
  seo: SeoMeta | null;
};

export type MediaLanding = {
  page: Page | null;
  sections: PageSection[];
  seo: SeoMeta | null;
  categories: ContentCategory[];
  menu: ContentCategory[];
  featured: MediaCardItem[];
  latestNews: MediaCardItem[];
  insights: MediaCardItem[];
  publications: MediaPublication[];
  updates: MediaCardItem[];
  events: MediaEvent[];
  coverage: MediaCoverage[];
  featuredResources: MediaCardItem[];
  pressFiles: MediaPressResourceCard[];
  contact: {
    label: string;
    email: string | null;
  } | null;
  searchOptions: MediaSearchOptions;
};

export type MediaPressResourceCard = {
  id: string;
  title: string;
  kit: string;
  groupLabel: string | null;
  fileId: string;
  fileName: string | null;
  url: string | null;
  alt: string | null;
  displayOrder: number;
};

export type MediaSearchOptions = {
  contentTypes: string[];
  domains: string[];
  platforms: Array<Pick<Platform, "id" | "name" | "slug">>;
  branches: Array<Pick<Branch, "id" | "name" | "slug">>;
  programs: Array<Pick<ResearchProgram, "id" | "name" | "slug">>;
  pipelines: Array<Pick<Pipeline, "id" | "name" | "slug" | "domain" | "domain_slug">>;
  authors: Array<Pick<Author, "id" | "full_name">>;
  years: number[];
  topics: Array<Pick<ContentCategory, "slug" | "name">>;
};

export function emptyMediaFilters(): MediaFilters {
  return {
    q: "",
    type: "",
    domain: "",
    platform: "",
    branch: "",
    program: "",
    pipeline: "",
    author: "",
    year: "",
    topic: "",
    eventStatus: "",
    category: "",
  };
}

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseMediaFilters(params: Record<string, string | string[] | undefined>): MediaFilters {
  return {
    q: first(params.q).slice(0, 120),
    type: first(params.type),
    domain: first(params.domain),
    platform: first(params.platform),
    branch: first(params.branch),
    program: first(params.program),
    pipeline: first(params.pipeline),
    author: first(params.author),
    year: first(params.year),
    topic: first(params.topic),
    eventStatus: first(params.status),
    category: first(params.category),
  };
}

export function mediaFiltersToQuery(filters: MediaFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (!value) continue;
    const queryKey = key === "eventStatus" ? "status" : key;
    params.set(queryKey, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function hasMediaFilters(filters: MediaFilters): boolean {
  return Object.values(filters).some(Boolean);
}

export function mediaPublicUrl(bucket: string | null, path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !bucket || !path) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

function contentRoute(contentType: string, slug: string): string {
  switch (contentType) {
    case "news":
    case "press_release":
      return `${MEDIA_BASE}/news/${slug}`;
    case "insight":
      return `${MEDIA_BASE}/insights/${slug}`;
    case "blog":
      return `${MEDIA_BASE}/blog/${slug}`;
    case "media_coverage":
      return `${MEDIA_BASE}/coverage/${slug}`;
    case "event":
      return `${MEDIA_BASE}/events/${slug}`;
    case "press_resource":
      return `${MEDIA_BASE}/press`;
    case "media_asset":
      return `${MEDIA_BASE}/design-kit`;
    default:
      return MEDIA_BASE;
  }
}

function mapSearchRow(row: MediaSearchResult): MediaCardItem {
  return {
    id: row.id,
    kind: row.kind === "publication" ? "publication" : "content",
    contentType: row.content_type,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? null,
    publishedAt: row.published_at ?? null,
    categoryName: row.category_name ?? null,
    categorySlug: row.category_slug ?? null,
    thumbnailUrl: mediaPublicUrl(row.thumbnail_bucket ?? null, row.thumbnail_path ?? null),
    thumbnailAlt: row.thumbnail_alt ?? null,
    route: row.route,
    source: row.source ?? null,
    publicationName: row.publication_name ?? null,
    externalUrl: row.external_url ?? null,
    featured: false,
    authors: [],
  };
}

function mapContentRow(row: MediaContent): MediaCardItem {
  const authors = Array.isArray(row.authors)
    ? (row.authors as Array<{ id: string; name: string; role?: string | null }>)
    : [];
  return {
    id: row.id ?? "",
    kind: "content",
    contentType: row.content_type ?? "news",
    title: row.title ?? "",
    slug: row.slug ?? "",
    excerpt: row.excerpt ?? null,
    publishedAt: row.published_at ?? null,
    categoryName: row.category_name ?? null,
    categorySlug: row.category_slug ?? null,
    thumbnailUrl: mediaPublicUrl(row.thumbnail_bucket ?? null, row.thumbnail_path ?? null),
    thumbnailAlt: row.thumbnail_alt ?? null,
    route: contentRoute(row.content_type ?? "news", row.slug ?? ""),
    source: null,
    publicationName: null,
    externalUrl: null,
    featured: row.featured === true,
    authors,
  };
}

function mapPublicationRow(row: MediaPublication): MediaCardItem {
  const authors = Array.isArray(row.authors)
    ? (row.authors as Array<{ id: string; name: string }>)
    : [];
  return {
    id: row.id ?? "",
    kind: "publication",
    contentType: "publication",
    title: row.title ?? "",
    slug: row.slug ?? "",
    excerpt: row.media_facing_summary ?? row.abstract ?? null,
    publishedAt: row.published_at ?? null,
    categoryName: "Research & Publications",
    categorySlug: "research-publications",
    thumbnailUrl: null,
    thumbnailAlt: null,
    route: `${MEDIA_BASE}/publications/${row.slug ?? ""}`,
    source: null,
    publicationName: null,
    externalUrl: null,
    featured: row.featured === true,
    authors,
  };
}

async function fetchSearch(filters: MediaFilters): Promise<MediaCardItem[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("search_media", {
    p_q: filters.q || undefined,
    p_type: filters.type || undefined,
    p_domain: filters.domain || undefined,
    p_platform: filters.platform || undefined,
    p_branch: filters.branch || undefined,
    p_program: filters.program || undefined,
    p_pipeline: filters.pipeline || undefined,
    p_author: filters.author || undefined,
    p_year: filters.year ? Number.parseInt(filters.year, 10) : undefined,
    p_topic: filters.topic || filters.category || undefined,
  });
  if (error) {
    console.error("search_media failed", error.message);
    return [];
  }
  return (data ?? []).map(mapSearchRow);
}

export const getMediaSearch = unstable_cache(fetchSearch, ["media-search"], {
  revalidate: CACHE_SECONDS,
  tags: ["media"],
});

async function fetchCategories(menuOnly = false): Promise<ContentCategory[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  let query = supabase.from("content_categories").select("*").order("display_order");
  if (menuOnly) query = query.eq("show_in_menu", true);
  const { data, error } = await query;
  if (error) {
    console.error("content_categories read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getMediaCategories = unstable_cache(fetchCategories, ["media-categories"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "nav"],
});

async function fetchEvents(status = ""): Promise<MediaEvent[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  let query = supabase
    .from("v_media_events")
    .select("*")
    .order("starts_at", { ascending: status !== "past" });
  if (status) query = query.eq("event_status", status as "upcoming" | "live" | "past");
  const { data, error } = await query;
  if (error) {
    console.error("v_media_events read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getMediaEvents = unstable_cache(fetchEvents, ["media-events"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "media:event"],
});

async function fetchCoverage(): Promise<MediaCoverage[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("v_media_coverage")
    .select("*")
    .order("published_at", { ascending: false });
  if (error) {
    console.error("v_media_coverage read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getMediaCoverage = unstable_cache(fetchCoverage, ["media-coverage"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "media:media_coverage"],
});

async function fetchPublications(): Promise<MediaPublication[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("v_media_publications")
    .select("*")
    .order("published_year", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) {
    console.error("v_media_publications read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getMediaPublications = unstable_cache(fetchPublications, ["media-publications"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "media:publication", "research"],
});

async function fetchPressResources(): Promise<MediaPressResourceCard[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("v_media_press_resources")
    .select("*")
    .order("display_order");
  if (error) {
    console.error("v_media_press_resources read failed", error.message);
    return [];
  }
  return (data ?? []).map((row) => ({
    id: row.id ?? "",
    title: row.title ?? "",
    kit: row.kit ?? "press",
    groupLabel: row.group_label ?? null,
    fileId: row.file_id ?? "",
    fileName: row.file_name ?? null,
    url: mediaPublicUrl(row.bucket ?? null, row.path ?? null),
    alt: row.alt_text ?? null,
    displayOrder: row.display_order ?? 0,
  }));
}

export const getMediaPressResources = unstable_cache(
  fetchPressResources,
  ["media-press-resources"],
  { revalidate: CACHE_SECONDS, tags: ["media", "media:press_resource", "media:media_asset"] },
);

async function fetchRelations(): Promise<MediaRelation[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("v_media_relations").select("*");
  if (error) {
    console.error("v_media_relations read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getMediaRelations = unstable_cache(fetchRelations, ["media-relations"], {
  revalidate: CACHE_SECONDS,
  tags: ["media"],
});

async function fetchSearchOptions(): Promise<MediaSearchOptions> {
  const supabase = createPublicClient();
  if (!supabase) {
    return {
      contentTypes: [],
      domains: [],
      platforms: [],
      branches: [],
      programs: [],
      pipelines: [],
      authors: [],
      years: [],
      topics: [],
    };
  }

  const [contentResult, publicationResult, departmentResult, platformResult, branchResult, programResult, pipelineResult, authorResult, categoryResult] =
    await Promise.all([
      supabase.from("v_media_content").select("content_type").not("content_type", "is", null),
      supabase.from("v_media_publications").select("id").limit(1),
      supabase.from("departments").select("scientific_domains").eq("status", "published"),
      supabase
        .from("platforms")
        .select("id,name,slug")
        .eq("status", "published")
        .eq("is_visible", true)
        .order("display_order"),
      supabase
        .from("branches")
        .select("id,name,slug")
        .eq("status", "published")
        .eq("is_visible", true)
        .order("display_order"),
      supabase
        .from("research_programs")
        .select("id,name,slug")
        .eq("status", "published")
        .order("display_order"),
      supabase
        .from("pipelines")
        .select("id,name,slug,domain,domain_slug")
        .eq("status", "published")
        .eq("is_visible", true)
        .order("display_order"),
      supabase.from("authors").select("id,full_name").eq("status", "published").order("full_name"),
      supabase.from("content_categories").select("slug,name").order("display_order"),
    ]);

  const contentTypes = new Set<string>();
  for (const row of contentResult.data ?? []) {
    if (row.content_type) contentTypes.add(row.content_type);
  }
  if ((publicationResult.data ?? []).length > 0) contentTypes.add("publication");

  const domains = new Set<string>();
  for (const row of departmentResult.data ?? []) {
    for (const domain of row.scientific_domains ?? []) domains.add(domain);
  }

  const years = new Set<number>();
  const { data: mediaRows } = await supabase
    .from("v_media_content")
    .select("published_at")
    .not("published_at", "is", null);
  for (const row of mediaRows ?? []) {
    if (row.published_at) years.add(new Date(row.published_at).getUTCFullYear());
  }
  for (const row of (await supabase.from("v_media_publications").select("published_year")).data ?? []) {
    if (row.published_year) years.add(row.published_year);
  }

  return {
    contentTypes: [...contentTypes],
    domains: [...domains].sort(),
    platforms: platformResult.data ?? [],
    branches: branchResult.data ?? [],
    programs: programResult.data ?? [],
    pipelines: pipelineResult.data ?? [],
    authors: authorResult.data ?? [],
    years: [...years].sort((a, b) => b - a),
    topics: categoryResult.data ?? [],
  };
}

export const getMediaSearchOptions = unstable_cache(fetchSearchOptions, ["media-search-options"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "nav"],
});

async function fetchLanding(): Promise<MediaLanding> {
  const supabase = createPublicClient();
  const emptyOptions: MediaSearchOptions = {
    contentTypes: [],
    domains: [],
    platforms: [],
    branches: [],
    programs: [],
    pipelines: [],
    authors: [],
    years: [],
    topics: [],
  };
  if (!supabase) {
    return {
      page: null,
      sections: [],
      seo: null,
      categories: [],
      menu: [],
      featured: [],
      latestNews: [],
      insights: [],
      publications: [],
      updates: [],
      events: [],
      coverage: [],
      featuredResources: [],
      pressFiles: [],
      contact: null,
      searchOptions: emptyOptions,
    };
  }

  const [pageResult, categoryResult, searchResult, publications, events, coverage, pressFiles, featuredContent, featuredPublications, contactResult, options] =
    await Promise.all([
      supabase.from("pages").select("*").eq("slug", "media-insights").maybeSingle(),
      supabase.from("content_categories").select("*").order("display_order"),
      supabase.rpc("search_media", {}),
      fetchPublications(),
      fetchEvents(),
      fetchCoverage(),
      fetchPressResources(),
      supabase.from("v_media_content").select("*").eq("featured", true).order("published_at", { ascending: false }),
      supabase
        .from("v_media_publications")
        .select("*")
        .eq("featured", true)
        .order("published_at", { ascending: false }),
      supabase.from("contact_routes").select("label,destination_email").eq("route_key", "media").maybeSingle(),
      fetchSearchOptions(),
    ]);

  const sectionsResult = pageResult.data
    ? await supabase
        .from("page_sections")
        .select("*")
        .eq("page_id", pageResult.data.id)
        .order("position")
    : { data: [], error: null };
  const seoResult = pageResult.data
    ? await supabase
        .from("seo_meta")
        .select("*")
        .eq("content_type", "page")
        .eq("content_id", pageResult.data.id)
        .maybeSingle()
    : { data: null, error: null };

  const rows = (searchResult.data ?? []).map(mapSearchRow);
  const featured = [
    ...(featuredContent.data ?? []).map(mapContentRow),
    ...(featuredPublications.data ?? []).map(mapPublicationRow),
  ].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

  return {
    page: pageResult.data ?? null,
    sections: sectionsResult.data ?? [],
    seo: seoResult.data ?? null,
    categories: categoryResult.data ?? [],
    menu: (categoryResult.data ?? []).filter((category) => category.show_in_menu),
    featured,
    latestNews: rows.filter((row) => row.contentType === "news" || row.contentType === "press_release"),
    insights: rows.filter((row) => row.contentType === "insight"),
    publications,
    updates: rows.filter(
      (row) => row.contentType === "platform_update" || row.contentType === "pipeline_update",
    ),
    events,
    coverage,
    featuredResources: rows.filter(
      (row) => row.contentType === "press_resource" || row.contentType === "media_asset",
    ),
    pressFiles,
    contact: contactResult.data
      ? { label: contactResult.data.label, email: contactResult.data.destination_email }
      : null,
    searchOptions: options,
  };
}

export const getMediaLanding = unstable_cache(fetchLanding, ["media-landing"], {
  revalidate: CACHE_SECONDS,
  tags: ["media", "nav"],
});

export async function getMediaContentDetail(
  contentType: MediaContentType,
  slug: string,
): Promise<MediaContentDetail | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data: content, error } = await supabase
    .from("v_media_content")
    .select("*")
    .eq("content_type", contentType)
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("v_media_content detail read failed", error.message);
    return null;
  }
  if (!content?.id) return null;

  const [coverage, event, relations, seo] = await Promise.all([
    contentType === "media_coverage"
      ? supabase.from("v_media_coverage").select("*").eq("id", content.id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    contentType === "event"
      ? supabase.from("v_media_events").select("*").eq("id", content.id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from("v_media_relations").select("*").eq("content_item_id", content.id),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "content_item")
      .eq("content_id", content.id)
      .maybeSingle(),
  ]);

  return {
    content,
    coverage: coverage.data ?? null,
    event: event.data ?? null,
    relations: relations.data ?? [],
    seo: seo.data ?? null,
  };
}

export async function getMediaPublicationDetail(slug: string): Promise<MediaPublicationDetail | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data: publication, error } = await supabase
    .from("v_media_publications")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("v_media_publications detail read failed", error.message);
    return null;
  }
  if (!publication?.id) return null;

  const ids = publication.related_media_asset_ids ?? [];
  const [assets, seo] = await Promise.all([
    ids.length > 0
      ? supabase.from("media_assets").select("id,bucket,path,alt_text,file_name").in("id", ids)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "publication")
      .eq("content_id", publication.id)
      .maybeSingle(),
  ]);

  return {
    publication,
    relatedAssets: (assets.data ?? []).flatMap((asset) => {
      const url = mediaPublicUrl(asset.bucket, asset.path);
      return url
        ? [{ id: asset.id, url, alt: asset.alt_text, fileName: asset.file_name }]
        : [];
    }),
    seo: seo.data ?? null,
  };
}

export async function getMediaSitemapRows(): Promise<
  Array<{ url: string; lastModified: string; changeFrequency: "weekly"; priority: number }>
> {
  const rows = await getMediaSearch(emptyMediaFilters());
  return rows
    .filter((row) => row.route.startsWith(`${MEDIA_BASE}/`))
    .map((row) => ({
      url: row.route,
      lastModified: row.publishedAt ?? new Date().toISOString(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));
}

export function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export type { MediaCoverage, MediaEvent, MediaPublication, MediaRelation } from "@innovasci/db";

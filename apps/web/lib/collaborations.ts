/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { createServiceClient } from "@innovasci/db/service";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any };

export const COLLABORATION_CACHE_SECONDS = 300;

export const COLLABORATION_STATIC_PATHS = [
  "/collaborations",
  "/collaborations/partners",
  "/collaborations/areas",
  "/collaborations/projects",
  "/collaborations/case-studies",
  "/collaborations/partner-with-us",
] as const;

export const COLLABORATION_SECTION_ORDER = [
  "collab_hero",
  "collab_why",
  "partners",
  "areas",
  "models",
  "projects",
  "stories",
  "ecosystem",
  "partner_with_us",
  "contact",
] as const;

export type CollaborationSection = {
  id: string;
  type: string;
  position: number;
  data: Record<string, unknown>;
  status: string;
};

export type Partner = {
  id: string;
  name: string;
  slug: string;
  acronym: string | null;
  partnerTypeId: string;
  partnerTypeName: string;
  partnerTypeSlug: string;
  shortDescription: string | null;
  longDescription: unknown;
  logoUrl: string | null;
  logoAlt: string | null;
  coverUrl: string | null;
  website: string | null;
  country: string | null;
  destinationType: string;
  partnerStatus: string;
  areaNames: string[];
  featured: boolean;
  displayOrder: number;
  status: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type Collaboration = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  objective: string;
  collaborationStatus: string;
  startDate: string | null;
  endDate: string | null;
  featured: boolean;
  partnerId: string;
  partnerName: string;
  partnerSlug: string;
  modelName: string;
  modelSlug: string;
  areaName: string | null;
  areaSlug: string | null;
  researchId: string | null;
  researchName: string | null;
  researchSlug: string | null;
  pipelineId: string | null;
  pipelineName: string | null;
  pipelineSlug: string | null;
  branchNames: string[];
  branchSlugs: string[];
  platformNames: string[];
  platformSlugs: string[];
};

export type CollaborationProject = {
  id: string;
  title: string;
  slug: string;
  objective: string | null;
  projectStatus: string;
  startDate: string | null;
  outputs: unknown;
  collaborationId: string;
  collaborationTitle: string;
  collaborationSlug: string;
  partnerId: string;
  partnerName: string;
  partnerSlug: string;
  modelName: string;
  modelSlug: string;
  areaName: string | null;
  areaSlug: string | null;
  branchName: string | null;
  branchSlug: string | null;
  branchRoute: string | null;
  platformName: string | null;
  platformSlug: string | null;
  publicationTitles: string[];
  publicationSlugs: string[];
};

export type CaseStudy = {
  id: string;
  title: string;
  slug: string;
  partnerId: string;
  partnerName: string;
  partnerSlug: string;
  collaborationId: string | null;
  collaborationTitle: string | null;
  collaborationSlug: string | null;
  challenge: unknown;
  collaboration: unknown;
  approach: unknown;
  technologyScience: unknown;
  outcome: unknown;
  impact: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type CollaborationLanding = {
  page: Row | null;
  sections: CollaborationSection[];
  partners: Partner[];
  areas: Row[];
  models: Row[];
  projects: CollaborationProject[];
  caseStudies: CaseStudy[];
  collaborations: Collaboration[];
};

export type PartnerProfile = {
  partner: Partner;
  unlisted: boolean;
  collaborations: Collaboration[];
  projects: CollaborationProject[];
  caseStudies: CaseStudy[];
  timeline: Row[];
  publications: Row[];
  media: Row[];
  documents: Row[];
};

export type DirectoryOptions = {
  types: Row[];
  areas: Row[];
  models: Row[];
  branches: Row[];
  platforms: Row[];
  statuses: string[];
  years: number[];
};

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) as unknown as LooseClient;
}

async function rows(supabase: LooseClient, table: string, configure?: (query: any) => any): Promise<Row[]> {
  let query = supabase.from(table).select("*");
  if (configure) query = configure(query);
  const { data, error } = await query;
  if (error) {
    console.error(`${table} read failed`, error.message);
    return [];
  }
  return (data ?? []) as Row[];
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function publicUrl(bucket: string | null, path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !bucket || !path) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

function section(row: Row): CollaborationSection {
  return {
    id: String(row.id),
    type: String(row.type),
    position: Number(row.position ?? 0),
    data: row.data && typeof row.data === "object" && !Array.isArray(row.data) ? (row.data as Record<string, unknown>) : {},
    status: String(row.status ?? "draft"),
  };
}

export function partner(row: Row): Partner {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    acronym: text(row.acronym),
    partnerTypeId: String(row.partner_type_id),
    partnerTypeName: String(row.partner_type_name ?? ""),
    partnerTypeSlug: String(row.partner_type_slug ?? ""),
    shortDescription: text(row.short_description),
    longDescription: row.long_description ?? null,
    logoUrl: publicUrl(text(row.logo_bucket), text(row.logo_path)),
    logoAlt: text(row.logo_alt),
    coverUrl: publicUrl(text(row.cover_bucket), text(row.cover_path)),
    website: text(row.website),
    country: text(row.country),
    destinationType: String(row.destination_type ?? "internal"),
    partnerStatus: String(row.partner_status ?? "prospect"),
    areaNames: [],
    featured: Boolean(row.featured),
    displayOrder: number(row.display_order),
    status: String(row.status ?? "draft"),
    seoTitle: text(row.seo_title),
    seoDescription: text(row.seo_description),
  };
}

export function collaboration(row: Row): Collaboration {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: text(row.description),
    objective: String(row.objective ?? ""),
    collaborationStatus: String(row.collaboration_status ?? "proposed"),
    startDate: text(row.start_date),
    endDate: text(row.end_date),
    featured: Boolean(row.featured),
    partnerId: String(row.partner_id),
    partnerName: String(row.partner_name),
    partnerSlug: String(row.partner_slug),
    modelName: String(row.model_name),
    modelSlug: String(row.model_slug),
    areaName: text(row.area_name),
    areaSlug: text(row.area_slug),
    researchId: text(row.related_research_id),
    researchName: text(row.research_name),
    researchSlug: text(row.research_slug),
    pipelineId: text(row.related_pipeline_id),
    pipelineName: text(row.pipeline_name),
    pipelineSlug: text(row.pipeline_slug),
    branchNames: strings(row.branch_names),
    branchSlugs: strings(row.branch_slugs),
    platformNames: strings(row.platform_names),
    platformSlugs: strings(row.platform_slugs),
  };
}

export function project(row: Row): CollaborationProject {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    objective: text(row.objective),
    projectStatus: String(row.project_status ?? "upcoming"),
    startDate: text(row.start_date),
    outputs: row.outputs ?? null,
    collaborationId: String(row.collaboration_id),
    collaborationTitle: String(row.collaboration_title),
    collaborationSlug: String(row.collaboration_slug),
    partnerId: String(row.partner_id),
    partnerName: String(row.partner_name),
    partnerSlug: String(row.partner_slug),
    modelName: String(row.model_name),
    modelSlug: String(row.model_slug),
    areaName: text(row.area_name),
    areaSlug: text(row.area_slug),
    branchName: text(row.branch_name),
    branchSlug: text(row.branch_slug),
    branchRoute: text(row.branch_route),
    platformName: text(row.platform_name),
    platformSlug: text(row.platform_slug),
    publicationTitles: strings(row.publication_titles),
    publicationSlugs: strings(row.publication_slugs),
  };
}

export function caseStudy(row: Row): CaseStudy {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    partnerId: String(row.partner_id),
    partnerName: String(row.partner_name),
    partnerSlug: String(row.partner_slug),
    collaborationId: text(row.collaboration_id),
    collaborationTitle: text(row.collaboration_title),
    collaborationSlug: text(row.collaboration_slug),
    challenge: row.challenge ?? null,
    collaboration: row.collaboration ?? null,
    approach: row.approach ?? null,
    technologyScience: row.technology_science ?? null,
    outcome: row.outcome ?? null,
    impact: row.impact ?? null,
    seoTitle: text(row.seo_title),
    seoDescription: text(row.seo_description),
  };
}

async function fetchLanding(): Promise<CollaborationLanding> {
  const supabase = client();
  if (!supabase) return { page: null, sections: [], partners: [], areas: [], models: [], projects: [], caseStudies: [], collaborations: [] };

  const [pageRows, sectionRows, partnerRows, areaRows, modelRows, projectRows, caseRows, collaborationRows] = await Promise.all([
    rows(supabase, "pages", (q) => q.eq("slug", "collaborations").eq("status", "published").eq("is_visible", true).is("archived_at", null).limit(1)),
    rows(supabase, "page_sections", (q) => q.order("position")),
    rows(supabase, "v_public_partners", (q) => q.order("featured", { ascending: false }).order("display_order").order("name")),
    rows(supabase, "collaboration_areas", (q) => q.order("display_order")),
    rows(supabase, "collaboration_models", (q) => q.order("display_order")),
    rows(supabase, "v_public_projects", (q) => q.order("start_date", { ascending: false })),
    rows(supabase, "v_public_case_studies", (q) => q.order("created_at", { ascending: false })),
    rows(supabase, "v_public_collaborations", (q) => q.order("featured", { ascending: false }).order("title")),
  ]);

  const page = pageRows[0] ?? null;
  return {
    page,
    sections: page ? sectionRows.filter((row) => row.page_id === page.id && row.status === "published" && !row.archived_at).map(section) : [],
    partners: partnerRows.map(partner),
    areas: areaRows,
    models: modelRows,
    projects: projectRows.map(project),
    caseStudies: caseRows.map(caseStudy),
    collaborations: collaborationRows.map(collaboration),
  };
}

export const getCollaborationsLanding = unstable_cache(fetchLanding, ["collaborations-landing"], {
  revalidate: COLLABORATION_CACHE_SECONDS,
  tags: ["collaborations", "nav"],
});

export async function getDirectoryOptions(): Promise<DirectoryOptions> {
  const supabase = client();
  if (!supabase) return { types: [], areas: [], models: [], branches: [], platforms: [], statuses: [], years: [] };
  const [types, areas, models, branches, platforms, collaborations] = await Promise.all([
    rows(supabase, "partner_types", (q) => q.order("display_order")),
    rows(supabase, "collaboration_areas", (q) => q.order("display_order")),
    rows(supabase, "collaboration_models", (q) => q.order("display_order")),
    rows(supabase, "branches", (q) => q.eq("status", "published").order("name")),
    rows(supabase, "platforms", (q) => q.eq("status", "published").order("name")),
    rows(supabase, "v_public_collaborations", (q) => q.select("start_date, branch_slugs, platform_slugs, area_slug, model_slug, partner_status")),
  ]);
  const years = [...new Set(collaborations.map((row) => (row.start_date ? Number(String(row.start_date).slice(0, 4)) : null)).filter((year): year is number => Number.isFinite(year)))].sort((a, b) => b - a);
  const statuses = [...new Set(collaborations.map((row) => String(row.partner_status ?? "")).filter(Boolean))].sort();
  return { types, areas, models, branches, platforms, statuses, years };
}

export async function getPartnerDirectory(filters: {
  q?: string;
  type?: string;
  area?: string;
  model?: string;
  branch?: string;
  platform?: string;
  status?: string;
  year?: string;
  page?: number;
}): Promise<{
  partners: Partner[];
  total: number;
  page: number;
  pages: number;
  options: DirectoryOptions;
}> {
  const supabase = client();
  if (!supabase) return { partners: [], total: 0, page: 1, pages: 0, options: { types: [], areas: [], models: [], branches: [], platforms: [], statuses: [], years: [] } };
  const [partnerRows, collaborationRows, rawOptions] = await Promise.all([
    rows(supabase, "v_public_partners", (q) => q.order("featured", { ascending: false }).order("display_order").order("name")),
    rows(supabase, "v_public_collaborations", (q) => q.select("*")),
    getDirectoryOptions(),
  ]);
  const query = (filters.q ?? "").trim().toLowerCase();
  const byPartner = new Map<string, Collaboration[]>();
  for (const row of collaborationRows) {
    const item = collaboration(row);
    byPartner.set(item.partnerId, [...(byPartner.get(item.partnerId) ?? []), item]);
  }

  const candidates = partnerRows.map((row) => {
    const item = partner(row);
    const links = byPartner.get(item.id) ?? [];
    return {
      item: { ...item, areaNames: [...new Set(links.map((link) => link.areaName).filter((value): value is string => Boolean(value)))] },
      links,
    };
  });
  const matches = (item: Partner, links: Collaboration[], omit?: string) => {
    if (query && !`${item.name} ${item.shortDescription ?? ""} ${item.partnerTypeName}`.toLowerCase().includes(query)) return false;
    if (omit !== "type" && filters.type && item.partnerTypeSlug !== filters.type) return false;
    if (omit !== "area" && filters.area && !links.some((link) => link.areaSlug === filters.area)) return false;
    if (omit !== "model" && filters.model && !links.some((link) => link.modelSlug === filters.model)) return false;
    if (omit !== "branch" && filters.branch && !links.some((link) => link.branchSlugs.includes(filters.branch ?? ""))) return false;
    if (omit !== "platform" && filters.platform && !links.some((link) => link.platformSlugs.includes(filters.platform ?? ""))) return false;
    if (omit !== "status" && filters.status && item.partnerStatus !== filters.status) return false;
    if (omit !== "year" && filters.year && !links.some((link) => link.startDate?.startsWith(filters.year ?? ""))) return false;
    return true;
  };
  const filtered = candidates.filter(({ item, links }) => matches(item, links));
  const available = (omit: string) => candidates.filter(({ item, links }) => matches(item, links, omit));
  const typeIds = new Set(available("type").map(({ item }) => item.partnerTypeId));
  const areaSlugs = new Set(available("area").flatMap(({ links }) => links.map((link) => link.areaSlug).filter((value): value is string => Boolean(value))));
  const modelSlugs = new Set(available("model").flatMap(({ links }) => links.map((link) => link.modelSlug).filter((value): value is string => Boolean(value))));
  const branchSlugs = new Set(available("branch").flatMap(({ links }) => links.flatMap((link) => link.branchSlugs)));
  const platformSlugs = new Set(available("platform").flatMap(({ links }) => links.flatMap((link) => link.platformSlugs)));
  const statuses = [...new Set(available("status").map(({ item }) => item.partnerStatus))].sort();
  const years = [...new Set(available("year").flatMap(({ links }) => links.map((link) => link.startDate ? Number(link.startDate.slice(0, 4)) : null).filter((value): value is number => Number.isFinite(value))))].sort((a, b) => b - a);
  const options: DirectoryOptions = {
    types: rawOptions.types.filter((type) => typeIds.has(String(type.id))),
    areas: rawOptions.areas.filter((area) => areaSlugs.has(String(area.slug))),
    models: rawOptions.models.filter((model) => modelSlugs.has(String(model.slug))),
    branches: rawOptions.branches.filter((branch) => branchSlugs.has(String(branch.slug))),
    platforms: rawOptions.platforms.filter((platform) => platformSlugs.has(String(platform.slug))),
    statuses,
    years,
  };

  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.min(Math.max(1, filters.page ?? 1), pages);
  return {
    partners: filtered.slice((page - 1) * 12, page * 12).map(({ item }) => item),
    total: filtered.length,
    page,
    pages,
    options,
  };
}

async function serviceClientOrNull(): Promise<LooseClient | null> {
  try {
    return createServiceClient() as unknown as LooseClient;
  } catch {
    return null;
  }
}

export async function getPartnerProfile(slug: string): Promise<PartnerProfile | null> {
  const supabase = client();
  if (!supabase) return null;
  let partnerRows = await rows(supabase, "v_public_partners", (q) => q.eq("slug", slug).limit(1));
  let unlisted = false;

  if (partnerRows.length === 0) {
    const service = await serviceClientOrNull();
    if (!service) return null;
    const hidden = await rows(service, "partners", (q) => q.eq("slug", slug).eq("status", "published").in("visibility", ["public", "unlisted"]).limit(1));
    if (hidden.length === 0) return null;
    const hiddenRow = hidden[0]!;
    const typeRows = await rows(service, "partner_types", (q) => q.eq("id", hiddenRow.partner_type_id).limit(1));
    const logo = hiddenRow.logo ? await rows(service, "media_assets", (q) => q.eq("id", hiddenRow.logo).limit(1)) : [];
    partnerRows = [{
      ...hiddenRow,
      partner_type_name: typeRows[0]?.name ?? "",
      partner_type_slug: typeRows[0]?.slug ?? "",
      logo_bucket: logo[0]?.bucket ?? null,
      logo_path: logo[0]?.path ?? null,
      logo_alt: logo[0]?.alt_text ?? null,
    }];
    unlisted = true;
  }

  const partnerRow = partnerRows[0];
  if (!partnerRow) return null;
  const item = partner(partnerRow);
  const read = unlisted ? await serviceClientOrNull() : supabase;
  if (!read) return null;
  const service = await serviceClientOrNull();
  const [collaborationRows, projectRows, caseRows, timelineRows, mediaRows, documentRows] = await Promise.all([
    rows(read, "v_public_collaborations", (q) => q.eq("partner_id", item.id)),
    rows(read, "v_public_projects", (q) => q.eq("partner_id", item.id)),
    rows(read, "v_public_case_studies", (q) => q.eq("partner_id", item.id)),
    rows(read, "partnership_timeline_events", (q) => q.eq("partner_id", item.id).eq("is_public", true).order("event_date")),
    rows(read, "collaboration_media_links", (q) => q.eq("partner_id", item.id)),
    service ? rows(service, "partnership_documents", (q) => q.eq("partner_id", item.id).eq("visibility", "public").eq("scan_status", "clean").order("uploaded_at", { ascending: false })) : Promise.resolve([]),
  ]);

  const publicationRows = projectRows.length
    ? await rows(read, "project_publications", (q) => q.in("project_id", projectRows.map((row) => row.id)))
    : [];
  const publicationIds = publicationRows.map((row) => row.publication_id);
  const publications = publicationIds.length ? await rows(read, "publications", (q) => q.in("id", publicationIds)) : [];
  const mediaIds = mediaRows.map((row) => row.media_item_id);
  const media = mediaIds.length ? await rows(read, "content_items", (q) => q.in("id", mediaIds)) : [];

  return {
    partner: { ...item, areaNames: [...new Set(collaborationRows.map((row) => row.area_name).filter((value): value is string => typeof value === "string" && value.length > 0))] },
    unlisted,
    collaborations: collaborationRows.map(collaboration),
    projects: projectRows.map(project),
    caseStudies: caseRows.map(caseStudy),
    timeline: timelineRows,
    publications,
    media,
    documents: documentRows,
  };
}

export async function getFeaturedCollaborations(limit = 3): Promise<Collaboration[]> {
  const supabase = client();
  if (!supabase) return [];
  const rowsData = await rows(supabase, "v_public_collaborations", (q) => q.eq("featured", true).order("start_date", { ascending: false }).limit(limit));
  return rowsData.map(collaboration);
}

export async function getAreas(): Promise<Array<Row & { partnerCount: number }>> {
  const supabase = client();
  if (!supabase) return [];
  const [areas, collaborations] = await Promise.all([
    rows(supabase, "collaboration_areas", (q) => q.order("display_order")),
    rows(supabase, "v_public_collaborations", (q) => q.select("area_slug, partner_id")),
  ]);
  return areas.map((area) => ({
    ...area,
    partnerCount: new Set(collaborations.filter((row) => row.area_slug === area.slug).map((row) => row.partner_id)).size,
  }));
}

export async function getArea(slug: string): Promise<{ area: Row | null; partners: Partner[]; projects: CollaborationProject[] }> {
  const supabase = client();
  if (!supabase) return { area: null, partners: [], projects: [] };
  const [areaRows, collaborationRows, projectRows] = await Promise.all([
    rows(supabase, "collaboration_areas", (q) => q.eq("slug", slug).limit(1)),
    rows(supabase, "v_public_collaborations", (q) => q.eq("area_slug", slug)),
    rows(supabase, "v_public_projects", (q) => q.eq("area_slug", slug)),
  ]);
  const partnerIds = [...new Set(collaborationRows.map((row) => row.partner_id))];
  const partnerRows = partnerIds.length ? await rows(supabase, "v_public_partners", (q) => q.in("id", partnerIds).order("name")) : [];
  const areaName = areaRows[0]?.name ? String(areaRows[0].name) : null;
  return {
    area: areaRows[0] ?? null,
    partners: partnerRows.map((row) => ({ ...partner(row), areaNames: areaName ? [areaName] : [] })),
    projects: projectRows.map(project),
  };
}

export async function getProjects(status?: string): Promise<CollaborationProject[]> {
  const supabase = client();
  if (!supabase) return [];
  const data = await rows(supabase, "v_public_projects", (q) => (status ? q.eq("project_status", status) : q).order("start_date", { ascending: false }));
  return data.map(project);
}

export async function getProject(slug: string): Promise<{ project: CollaborationProject; partners: Partner[]; publications: Row[] } | null> {
  const supabase = client();
  if (!supabase) return null;
  const projectRows = await rows(supabase, "v_public_projects", (q) => q.eq("slug", slug).limit(1));
  if (projectRows.length === 0) return null;
  const item = project(projectRows[0]!);
  const [partnerRows, publicationRows] = await Promise.all([
    rows(supabase, "project_partners", (q) => q.eq("project_id", item.id)),
    rows(supabase, "project_publications", (q) => q.eq("project_id", item.id)),
  ]);
  const partnerIds = partnerRows.map((row) => row.partner_id);
  const publicationIds = publicationRows.map((row) => row.publication_id);
  const [partners, publications] = await Promise.all([
    partnerIds.length ? rows(supabase, "v_public_partners", (q) => q.in("id", partnerIds).order("name")) : Promise.resolve([]),
    publicationIds.length ? rows(supabase, "publications", (q) => q.in("id", publicationIds).order("published_year", { ascending: false })) : Promise.resolve([]),
  ]);
  return { project: item, partners: partners.map(partner), publications };
}

export async function getCaseStudies(): Promise<CaseStudy[]> {
  const supabase = client();
  if (!supabase) return [];
  const data = await rows(supabase, "v_public_case_studies", (q) => q.order("created_at", { ascending: false }));
  return data.map(caseStudy);
}

export async function getCaseStudy(slug: string): Promise<{ study: CaseStudy; partner: Partner | null } | null> {
  const supabase = client();
  if (!supabase) return null;
  const rowsData = await rows(supabase, "v_public_case_studies", (q) => q.eq("slug", slug).limit(1));
  if (rowsData.length === 0) return null;
  const study = caseStudy(rowsData[0]!);
  const partnerRows = await rows(supabase, "v_public_partners", (q) => q.eq("id", study.partnerId).limit(1));
  return { study, partner: partnerRows[0] ? partner(partnerRows[0]) : null };
}

export async function getPartnerApplicationOptions(): Promise<{
  types: Row[];
  models: Row[];
  platforms: Row[];
  branches: Row[];
}> {
  const supabase = client();
  if (!supabase) return { types: [], models: [], platforms: [], branches: [] };
  const [types, models, platforms, branches] = await Promise.all([
    rows(supabase, "partner_types", (q) => q.order("display_order")),
    rows(supabase, "collaboration_models", (q) => q.order("display_order")),
    rows(supabase, "platforms", (q) => q.eq("status", "published").order("name")),
    rows(supabase, "branches", (q) => q.eq("status", "published").order("name")),
  ]);
  return { types, models, platforms, branches };
}

export async function getCollaborationSitemapRows(): Promise<Array<{ url: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }>> {
  const supabase = client();
  if (!supabase) return [];
  const [partners, areas, projects, caseStudies] = await Promise.all([
    rows(supabase, "v_public_partners", (q) => q.select("slug")),
    rows(supabase, "collaboration_areas", (q) => q.select("slug")),
    rows(supabase, "v_public_projects", (q) => q.select("slug")),
    rows(supabase, "v_public_case_studies", (q) => q.select("slug")),
  ]);
  const now = new Date().toISOString();
  return [
    ...COLLABORATION_STATIC_PATHS.map((url) => ({ url, lastModified: now, changeFrequency: "monthly" as const, priority: url === "/collaborations" ? 0.8 : 0.6 })),
    ...areas.map((row) => ({ url: `/collaborations/areas/${row.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...partners.map((row) => ({ url: `/collaborations/partners/${row.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...projects.map((row) => ({ url: `/collaborations/projects/${row.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...caseStudies.map((row) => ({ url: `/collaborations/case-studies/${row.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}

export async function getPublicDocument(id: string): Promise<{ storagePath: string; title: string } | null> {
  const service = await serviceClientOrNull();
  if (!service) return null;
  const rowsData = await rows(service, "partnership_documents", (q) => q.eq("id", id).eq("visibility", "public").eq("scan_status", "clean").limit(1));
  if (rowsData.length === 0) return null;
  const document = rowsData[0]!;
  if (document.partner_id) {
    const parent = await rows(service, "partners", (q) => q.eq("id", document.partner_id).eq("status", "published").eq("visibility", "public").limit(1));
    if (parent.length === 0) return null;
  }
  if (document.collaboration_id) {
    const parent = await rows(service, "collaborations", (q) => q.eq("id", document.collaboration_id).eq("status", "published").eq("visibility", "public").limit(1));
    if (parent.length === 0) return null;
  }
  return { storagePath: String(document.storage_path), title: String(document.title) };
}

export function sectionData(section: CollaborationSection | undefined): Record<string, unknown> {
  return section?.data ?? {};
}

export function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export function listField(data: Record<string, unknown>, key: string): string[] {
  const value = data[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function ctaLinks(data: Record<string, unknown>): Array<{ label: string; href: string }> {
  const links: Array<{ label: string; href: string }> = [];
  const primaryLabel = textField(data, "primary_cta_label");
  const primaryHref = textField(data, "primary_cta_href");
  const secondaryLabel = textField(data, "secondary_cta_label");
  const secondaryHref = textField(data, "secondary_cta_href");
  if (primaryLabel && primaryHref) links.push({ label: primaryLabel, href: primaryHref });
  if (secondaryLabel && secondaryHref) links.push({ label: secondaryLabel, href: secondaryHref });
  return links;
}

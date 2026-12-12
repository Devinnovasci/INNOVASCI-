import "server-only";

import { unstable_cache } from "next/cache";
import {
  createPublicClient,
  type Branch,
  type Page,
  type PageSection,
  type Platform,
  type PlatformCapability,
  type PlatformCategory,
  type PlatformComponent,
  type PlatformRelationship,
  type PlatformTechnologyLink,
  type Pipeline,
  type PipelineStage,
  type PipelineSummary,
  type ProgramLink,
  type ProgramMilestone,
  type ProgramSearchResult,
  type PublicPipeline,
  type PublicProgram,
  type SeoMeta,
} from "@innovasci/db";
import type { PlatformType } from "./site";

export const CACHE_SECONDS = 300;

export type PlatformListItem = {
  id: string;
  slug: string;
  name: string;
  acronym: string | null;
  tagline: string | null;
  shortDescription: string | null;
  categorySlug: string;
  platformType: PlatformType;
  featured: boolean;
  displayOrder: number;
  logoUrl: string | null;
  logoAlt: string | null;
};

export type MenuCategory = PlatformCategory & { platforms: PlatformListItem[] };

export type PlatformDetail = {
  platform: Platform;
  category: PlatformCategory | null;
  logoUrl: string | null;
  capabilities: PlatformCapability[];
  components: PlatformComponent[];
  technologies: PlatformTechnologyLink[];
  relationships: Array<
    PlatformRelationship & {
      direction: "outgoing" | "incoming";
      other: Pick<Platform, "id" | "slug" | "name" | "acronym" | "tagline">;
    }
  >;
  branches: Branch[];
  pipeline: Pick<Pipeline, "slug" | "name"> | null;
  seo: SeoMeta | null;
};

export type PlatformsPage = {
  page: Page | null;
  sections: PageSection[];
  seo: SeoMeta | null;
};

function publicUrl(bucket: string, path: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

async function mediaMap(ids: Array<string | null>): Promise<
  Map<string, { url: string; alt: string | null }>
> {
  const supabase = createPublicClient();
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, { url: string; alt: string | null }>();
  if (!supabase || unique.length === 0) return map;

  const { data, error } = await supabase
    .from("media_assets")
    .select("id,bucket,path,alt_text")
    .in("id", unique);

  if (error) {
    console.error("media_assets read failed", error.message);
    return map;
  }

  for (const asset of data ?? []) {
    const url = publicUrl(asset.bucket, asset.path);
    if (url) map.set(asset.id, { url, alt: asset.alt_text });
  }
  return map;
}

async function fetchCategories(): Promise<PlatformCategory[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("platform_categories")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) {
    console.error("platform_categories read failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getPlatformCategories = unstable_cache(
  fetchCategories,
  ["platform-categories"],
  { revalidate: CACHE_SECONDS, tags: ["platforms", "nav"] },
);

async function fetchPlatformListing(
  q: string,
  category: string,
  type: PlatformType | "",
  featured: boolean,
): Promise<PlatformListItem[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("search_platforms", {
    p_q: q || undefined,
    p_category: category || undefined,
    p_type: type || undefined,
    p_featured: featured ? true : undefined,
  });

  if (error) {
    console.error("search_platforms failed", error.message);
    return [];
  }

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: logos } = await supabase
    .from("platforms")
    .select("id,logo_id")
    .in(
      "id",
      rows.map((row) => row.id),
    );

  const logoByPlatform = new Map((logos ?? []).map((row) => [row.id, row.logo_id]));
  const media = await mediaMap([...logoByPlatform.values()]);

  return rows.map((row) => {
    const logoId = logoByPlatform.get(row.id) ?? null;
    const asset = logoId ? media.get(logoId) : undefined;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      acronym: row.acronym ?? null,
      tagline: row.tagline ?? null,
      shortDescription: row.short_description ?? null,
      categorySlug: row.category_slug,
      platformType: row.platform_type,
      featured: row.featured,
      displayOrder: row.display_order,
      logoUrl: asset?.url ?? null,
      logoAlt: asset?.alt ?? null,
    };
  });
}

export const getPlatformListing = unstable_cache(
  fetchPlatformListing,
  ["platform-listing"],
  { revalidate: CACHE_SECONDS, tags: ["platforms"] },
);

async function fetchMenu(): Promise<MenuCategory[]> {
  const [categories, platforms] = await Promise.all([
    fetchCategories(),
    fetchPlatformListing("", "", "", false),
  ]);

  return categories
    .map((category) => ({
      ...category,
      platforms: platforms.filter((platform) => platform.categorySlug === category.slug),
    }))
    .filter((category) => category.platforms.length > 0);
}

export const getPlatformMenu = unstable_cache(fetchMenu, ["platform-menu"], {
  revalidate: CACHE_SECONDS,
  tags: ["platforms", "nav"],
});

async function fetchPlatformDetail(slug: string): Promise<PlatformDetail | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data: platform, error } = await supabase
    .from("platforms")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("platform read failed", error.message);
    return null;
  }
  if (!platform) return null;

  const [
    categoryResult,
    capabilityResult,
    componentResult,
    technologyResult,
    relationshipResult,
    branchLinkResult,
    pipelineResult,
    seoResult,
  ] = await Promise.all([
    platform.category_id
      ? supabase
          .from("platform_categories")
          .select("*")
          .eq("id", platform.category_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("platform_capabilities")
      .select("*")
      .eq("platform_id", platform.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("platform_components")
      .select("*")
      .eq("parent_platform_id", platform.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("platform_technology_links")
      .select("*")
      .eq("platform_id", platform.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("platform_relationships")
      .select("*")
      .or(`from_platform_id.eq.${platform.id},to_platform_id.eq.${platform.id}`)
      .order("display_order", { ascending: true }),
    supabase.from("platform_branch_links").select("branch_id").eq("platform_id", platform.id),
    supabase
      .from("pipelines")
      .select("slug,name")
      .eq("platform_id", platform.id)
      .eq("status", "published")
      .maybeSingle(),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "platforms")
      .eq("content_id", platform.id)
      .maybeSingle(),
  ]);

  const relationships = relationshipResult.data ?? [];
  const otherIds = [
    ...new Set(
      relationships.map((relationship) =>
        relationship.from_platform_id === platform.id
          ? relationship.to_platform_id
          : relationship.from_platform_id,
      ),
    ),
  ];

  const [otherPlatformsResult, branchesResult, logoMedia] = await Promise.all([
    otherIds.length
      ? supabase
          .from("platforms")
          .select("id,slug,name,acronym,tagline")
          .in("id", otherIds)
      : Promise.resolve({ data: [], error: null }),
    branchLinkResult.data && branchLinkResult.data.length > 0
      ? supabase
          .from("branches")
          .select("*")
          .in(
            "id",
            branchLinkResult.data.map((link) => link.branch_id),
          )
          .order("display_order", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    mediaMap([platform.logo_id]),
  ]);

  const otherById = new Map((otherPlatformsResult.data ?? []).map((row) => [row.id, row]));
  const logo = platform.logo_id ? logoMedia.get(platform.logo_id) : undefined;

  return {
    platform,
    category: categoryResult.data ?? null,
    logoUrl: logo?.url ?? null,
    capabilities: capabilityResult.data ?? [],
    components: componentResult.data ?? [],
    technologies: technologyResult.data ?? [],
    relationships: relationships.flatMap((relationship) => {
      const outgoing = relationship.from_platform_id === platform.id;
      const other = otherById.get(
        outgoing ? relationship.to_platform_id : relationship.from_platform_id,
      );
      if (!other) return [];
      return [{ ...relationship, direction: outgoing ? "outgoing" : "incoming", other }];
    }),
    branches: branchesResult.data ?? [],
    pipeline: pipelineResult.data ?? null,
    seo: seoResult.data ?? null,
  };
}

export const getPlatformDetail = unstable_cache(fetchPlatformDetail, ["platform-detail"], {
  revalidate: CACHE_SECONDS,
  tags: ["platforms"],
});

async function fetchPlatformsPage(): Promise<PlatformsPage> {
  const supabase = createPublicClient();
  if (!supabase) return { page: null, sections: [], seo: null };

  const { data: page } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", "platforms")
    .maybeSingle();

  if (!page) return { page: null, sections: [], seo: null };

  const [sectionsResult, seoResult] = await Promise.all([
    supabase
      .from("page_sections")
      .select("*")
      .eq("page_id", page.id)
      .order("position", { ascending: true }),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "pages")
      .eq("content_id", page.id)
      .maybeSingle(),
  ]);

  return {
    page,
    sections: sectionsResult.data ?? [],
    seo: seoResult.data ?? null,
  };
}

export const getPlatformsPage = unstable_cache(fetchPlatformsPage, ["platforms-page"], {
  revalidate: CACHE_SECONDS,
  tags: ["platforms", "nav"],
});

async function fetchPlatformSlugs(): Promise<string[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase.from("platforms").select("slug").order("slug");
  return (data ?? []).map((row) => row.slug);
}

export const getPlatformSlugs = unstable_cache(fetchPlatformSlugs, ["platform-slugs"], {
  revalidate: CACHE_SECONDS,
  tags: ["platforms"],
});

export async function getSitemapEntries(): Promise<
  Array<{ url: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }>
> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const [platformsResult, pagesResult] = await Promise.all([
    supabase.from("platforms").select("slug,updated_at").order("slug"),
    supabase.from("pages").select("route,updated_at").order("route"),
  ]);

  return [
    ...(pagesResult.data ?? []).map((page) => ({
      url: page.route,
      lastModified: page.updated_at,
      changeFrequency: "monthly" as const,
      priority: page.route === "/" ? 1 : 0.8,
    })),
    ...(platformsResult.data ?? []).map((platform) => ({
      url: `/platforms/${platform.slug}`,
      lastModified: platform.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}

export type RelationshipEdge = {
  id: string;
  from: string;
  to: string;
  kind: PlatformRelationship["kind"];
  label: string | null;
  displayOrder: number;
};

async function fetchRelationshipEdges(): Promise<RelationshipEdge[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("platform_relationships")
    .select("id,from_platform_id,to_platform_id,kind,label,display_order")
    .order("display_order", { ascending: true });

  if (error) {
    console.error("platform_relationships read failed", error.message);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    from: row.from_platform_id,
    to: row.to_platform_id,
    kind: row.kind,
    label: row.label,
    displayOrder: row.display_order,
  }));
}

export const getRelationshipEdges = unstable_cache(
  fetchRelationshipEdges,
  ["platform-relationship-edges"],
  { revalidate: CACHE_SECONDS, tags: ["platforms"] },
);

// ---------------------------------------------------------------------------
// Pipelines (PAGE_04)
// ---------------------------------------------------------------------------

export type PipelineMenuEntry = {
  id: string;
  platformSlug: string;
  platformName: string;
  name: string;
  slug: string;
  domain: string | null;
  domainSlug: string | null;
  endProductType: string | null;
};

export type PipelineMenuItem = {
  platformSlug: string;
  platformName: string;
  pipelines: PipelineMenuEntry[];
};

export type PipelineLanding = {
  page: Page | null;
  sections: PageSection[];
  seo: SeoMeta | null;
  summaries: PipelineSummary[];
  pipelines: PublicPipeline[];
  programs: ProgramSearchResult[];
  stagesByTemplate: Record<string, PipelineStage[]>;
};

export type PipelineHub = {
  platform: Platform;
  pipelines: PublicPipeline[];
  programs: ProgramSearchResult[];
  stagesByTemplate: Record<string, PipelineStage[]>;
  seo: SeoMeta | null;
};

export type ProgramDetail = {
  program: PublicProgram;
  pipeline: PublicPipeline | null;
  platform: Platform;
  stages: PipelineStage[];
  milestones: ProgramMilestone[];
  links: ProgramLink[];
  technologies: PlatformTechnologyLink[];
  seo: SeoMeta | null;
};

async function fetchPipelineMenu(): Promise<PipelineMenuItem[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("v_public_pipelines")
    .select("id,platform_slug,platform_name,name,slug,domain,domain_slug,end_product_type,display_order,platform_display_order")
    .order("platform_display_order")
    .order("display_order");

  if (error) {
    console.error("v_public_pipelines read failed", error.message);
    return [];
  }

  const groups = new Map<string, PipelineMenuItem>();
  for (const row of data ?? []) {
    if (!row.platform_slug) continue;
    const group = groups.get(row.platform_slug) ?? {
      platformSlug: row.platform_slug,
      platformName: row.platform_name ?? row.platform_slug,
      pipelines: [],
    };
    group.pipelines.push({
      id: row.id ?? "",
      platformSlug: row.platform_slug,
      platformName: row.platform_name ?? row.platform_slug,
      name: row.name ?? "",
      slug: row.slug ?? "",
      domain: row.domain ?? null,
      domainSlug: row.domain_slug ?? null,
      endProductType: row.end_product_type ?? null,
    });
    groups.set(row.platform_slug, group);
  }
  return [...groups.values()];
}

export const getPipelineMenu = unstable_cache(fetchPipelineMenu, ["pipeline-menu"], {
  revalidate: CACHE_SECONDS,
  tags: ["pipelines", "nav"],
});

async function fetchStages(templateIds: string[]): Promise<Record<string, PipelineStage[]>> {
  const supabase = createPublicClient();
  const map: Record<string, PipelineStage[]> = {};
  const ids = [...new Set(templateIds.filter(Boolean))];
  if (!supabase || ids.length === 0) return map;

  const { data, error } = await supabase
    .from("pipeline_stage_template_stages")
    .select("*")
    .in("template_id", ids)
    .order("position", { ascending: true });

  if (error) {
    console.error("pipeline stages read failed", error.message);
    return map;
  }
  for (const stage of data ?? []) {
    const list = map[stage.template_id] ?? [];
    list.push(stage);
    map[stage.template_id] = list;
  }
  return map;
}

async function fetchPipelineLanding(): Promise<PipelineLanding> {
  const supabase = createPublicClient();
  if (!supabase) {
    return {
      page: null,
      sections: [],
      seo: null,
      summaries: [],
      pipelines: [],
      programs: [],
      stagesByTemplate: {},
    };
  }

  const [pageResult, summaryResult, pipelineResult, programResult] = await Promise.all([
    supabase.from("pages").select("*").eq("slug", "pipelines").maybeSingle(),
    supabase.rpc("public_pipeline_summary"),
    supabase.from("v_public_pipelines").select("*").order("platform_display_order").order("display_order"),
    supabase.rpc("search_programs", {
      p_q: undefined,
      p_platform: undefined,
      p_domain: undefined,
      p_stage: undefined,
      p_status: undefined,
    }),
  ]);

  if (pageResult.error) console.error("pipelines page read failed", pageResult.error.message);
  if (summaryResult.error) console.error("pipeline summary read failed", summaryResult.error.message);
  if (pipelineResult.error) console.error("public pipelines read failed", pipelineResult.error.message);
  if (programResult.error) console.error("public programs read failed", programResult.error.message);

  const page = pageResult.data ?? null;
  let sections: PageSection[] = [];
  let seo: SeoMeta | null = null;
  if (page) {
    const [sectionResult, seoResult] = await Promise.all([
      supabase
        .from("page_sections")
        .select("*")
        .eq("page_id", page.id)
        .order("position", { ascending: true }),
      supabase
        .from("seo_meta")
        .select("*")
        .eq("content_type", "pages")
        .eq("content_id", page.id)
        .maybeSingle(),
    ]);
    sections = sectionResult.data ?? [];
    seo = seoResult.data ?? null;
  }

  const pipelines = pipelineResult.data ?? [];
  return {
    page,
    sections,
    seo,
    summaries: summaryResult.data ?? [],
    pipelines,
    programs: programResult.data ?? [],
    stagesByTemplate: await fetchStages(pipelines.map((row) => row.stage_template_id ?? "")),
  };
}

export const getPipelineLanding = unstable_cache(
  fetchPipelineLanding,
  ["pipeline-landing"],
  { revalidate: CACHE_SECONDS, tags: ["pipelines", "home", "nav"] },
);

async function fetchPipelineHub(platformSlug: string): Promise<PipelineHub | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data: platform, error } = await supabase
    .from("platforms")
    .select("*")
    .eq("slug", platformSlug)
    .maybeSingle();
  if (error) {
    console.error("pipeline platform read failed", error.message);
    return null;
  }
  if (!platform) return null;

  const [pipelineResult, programResult, seoResult] = await Promise.all([
    supabase
      .from("v_public_pipelines")
      .select("*")
      .eq("platform_slug", platformSlug)
      .order("display_order"),
    supabase.rpc("search_programs", {
      p_q: undefined,
      p_platform: platformSlug,
      p_domain: undefined,
      p_stage: undefined,
      p_status: undefined,
    }),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "platforms")
      .eq("content_id", platform.id)
      .maybeSingle(),
  ]);

  if (pipelineResult.error) console.error("pipeline hub read failed", pipelineResult.error.message);
  if (programResult.error) console.error("pipeline programs read failed", programResult.error.message);

  const pipelines = pipelineResult.data ?? [];
  return {
    platform,
    pipelines,
    programs: programResult.data ?? [],
    stagesByTemplate: await fetchStages(pipelines.map((row) => row.stage_template_id ?? "")),
    seo: seoResult.data ?? null,
  };
}

export const getPipelineHub = unstable_cache(fetchPipelineHub, ["pipeline-hub"], {
  revalidate: CACHE_SECONDS,
  tags: ["pipelines", "nav"],
});

async function fetchProgramDetail(
  platformSlug: string,
  domainSlug: string | null,
  programSlug: string,
): Promise<ProgramDetail | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  let query = supabase
    .from("v_public_programs")
    .select("*")
    .eq("platform_slug", platformSlug)
    .eq("slug", programSlug);
  query = domainSlug ? query.eq("domain_slug", domainSlug) : query.is("domain_slug", null);
  const { data: program, error } = await query.maybeSingle();
  if (error) {
    console.error("program read failed", error.message);
    return null;
  }
  if (!program || !program.id || !program.platform_id || !program.pipeline_id) return null;

  const [platformResult, pipelineResult, milestoneResult, linkResult, technologyResult, seoResult] =
    await Promise.all([
      supabase.from("platforms").select("*").eq("id", program.platform_id).maybeSingle(),
      supabase.from("v_public_pipelines").select("*").eq("id", program.pipeline_id).maybeSingle(),
      supabase
        .from("program_milestones")
        .select("*")
        .eq("program_id", program.id)
        .order("stage_key"),
      supabase
        .from("program_links")
        .select("*")
        .eq("program_id", program.id)
        .order("link_type"),
      supabase
        .from("platform_technology_links")
        .select("*")
        .eq("platform_id", program.platform_id)
        .order("display_order"),
      supabase
        .from("seo_meta")
        .select("*")
        .eq("content_type", "programs")
        .eq("content_id", program.id)
        .maybeSingle(),
    ]);

  if (!platformResult.data || !pipelineResult.data) return null;
  const pipeline = pipelineResult.data;
  const stages = (await fetchStages([pipeline.stage_template_id ?? ""]))[
    pipeline.stage_template_id ?? ""
  ] ?? [];

  return {
    program,
    pipeline,
    platform: platformResult.data,
    stages,
    milestones: milestoneResult.data ?? [],
    links: linkResult.data ?? [],
    technologies: technologyResult.data ?? [],
    seo: seoResult.data ?? null,
  };
}

export const getProgramDetail = unstable_cache(fetchProgramDetail, ["program-detail"], {
  revalidate: CACHE_SECONDS,
  tags: ["pipelines"],
});

async function fetchPipelineSitemapRows(): Promise<
  Array<{ url: string; lastModified: string; changeFrequency: "weekly" | "monthly"; priority: number }>
> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const [pipelinesResult, programsResult] = await Promise.all([
    supabase
      .from("v_public_pipelines")
      .select("platform_slug,domain_slug,updated_at")
      .order("platform_slug"),
    supabase
      .from("v_public_programs")
      .select("platform_slug,domain_slug,slug,updated_at")
      .order("slug"),
  ]);

  return [
    ...(pipelinesResult.data ?? []).flatMap((pipeline) => {
      if (!pipeline.platform_slug) return [];
      const url = pipeline.domain_slug
        ? `/pipelines/${pipeline.platform_slug}/${pipeline.domain_slug}`
        : `/pipelines/${pipeline.platform_slug}`;
      return [{
        url,
        lastModified: pipeline.updated_at ?? new Date().toISOString(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }];
    }),
    ...(programsResult.data ?? []).flatMap((program) => {
      if (!program.platform_slug || !program.slug) return [];
      const url = program.domain_slug
        ? `/pipelines/${program.platform_slug}/${program.domain_slug}/${program.slug}`
        : `/pipelines/${program.platform_slug}/${program.slug}`;
      return [{
        url,
        lastModified: program.updated_at ?? new Date().toISOString(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }];
    }),
  ];
}

export const getPipelineSitemapRows = unstable_cache(
  fetchPipelineSitemapRows,
  ["pipeline-sitemap"],
  { revalidate: CACHE_SECONDS, tags: ["pipelines"] },
);

export type ProgramFilterInput = {
  q: string;
  platform: string;
  domain: string;
  stage: string;
  status: string;
};

async function fetchProgramSearch(filters: ProgramFilterInput): Promise<ProgramSearchResult[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("search_programs", {
    p_q: filters.q || undefined,
    p_platform: filters.platform || undefined,
    p_domain: filters.domain || undefined,
    p_stage: filters.stage || undefined,
    p_status: (filters.status || undefined) as ProgramSearchResult["status"] | undefined,
  });
  if (error) {
    console.error("search_programs failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getProgramSearch = unstable_cache(fetchProgramSearch, ["program-search"], {
  revalidate: CACHE_SECONDS,
  tags: ["pipelines"],
});

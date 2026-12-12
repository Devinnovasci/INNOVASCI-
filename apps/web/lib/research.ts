import "server-only";

import { unstable_cache } from "next/cache";
import {
  createPublicClient,
  type ResearchDepartment,
  type ResearchHubContent,
  type ResearchImpact,
  type ResearchIp,
  type ResearchLaboratory,
  type ResearchPartnership,
  type ResearchProgram,
  type ResearchProject,
  type ResearchPublication,
  type ResearchPublicationSearch,
  type ResearchResource,
  type ResearchTechnology,
  type Researcher,
  type SeoMeta,
} from "@innovasci/db";
import { CACHE_SECONDS } from "./data";

export const RESEARCH_SECTION_KEYS = [
  "hero",
  "overview",
  "institute",
  "impact",
  "cta",
  "navigation",
] as const;

export type ResearchSectionKey = (typeof RESEARCH_SECTION_KEYS)[number];

export type ImpactMetricConfig = {
  key: string;
  label: string;
  enabled: boolean;
};

export type ImpactConfig = {
  metrics: ImpactMetricConfig[];
  show_zero: boolean;
};

export type ResearchLink = { label: string; href: string; description?: string };

export type ResearchNavigation = {
  links: ResearchLink[];
  opportunities: ResearchLink[];
};

export type ResearchLanding = {
  sections: Record<ResearchSectionKey, ResearchHubContent | null>;
  seo: SeoMeta | null;
  departments: ResearchDepartment[];
  laboratories: ResearchLaboratory[];
  programs: ResearchProgram[];
  projects: ResearchProject[];
  researchers: Researcher[];
  publications: ResearchPublication[];
  resources: ResearchResource[];
  technologies: ResearchTechnology[];
  intellectualProperty: ResearchIp[];
  partnerships: ResearchPartnership[];
  impact: ResearchImpact[];
  impactConfig: ImpactConfig;
  navigation: ResearchNavigation;
};

export const DEFAULT_IMPACT_METRICS: ImpactMetricConfig[] = [
  { key: "research_projects", label: "Research Projects", enabled: true },
  { key: "publications", label: "Publications", enabled: true },
  { key: "researchers", label: "Researchers", enabled: true },
  { key: "collaborations", label: "Collaborations", enabled: true },
  { key: "patents", label: "Patents", enabled: true },
  { key: "technologies", label: "Technologies", enabled: true },
  { key: "laboratories", label: "Laboratories", enabled: true },
];

export const DEFAULT_NAVIGATION: ResearchNavigation = {
  links: [
    { label: "Departments", href: "/research/departments" },
    { label: "Laboratories", href: "/research/laboratories" },
    { label: "Programs", href: "/research/programs" },
    { label: "Projects", href: "/research/projects" },
    { label: "Researchers", href: "/research/researchers" },
    { label: "Publications", href: "/research/publications" },
    { label: "Scientific Resources", href: "/research/resources" },
    { label: "Technology & Innovation", href: "/research/technologies" },
    { label: "Intellectual Property", href: "/research/ip" },
    { label: "Partnerships", href: "/research/partnerships" },
    { label: "Research Opportunities", href: "/research/opportunities" },
    { label: "Research Impact", href: "/research/impact" },
  ],
  opportunities: [],
};

export const RESEARCH_LIST_SECTIONS = [
  "departments",
  "laboratories",
  "programs",
  "projects",
  "researchers",
  "publications",
  "resources",
  "technologies",
  "ip",
  "partnerships",
  "opportunities",
  "impact",
] as const;

export type ResearchListSection = (typeof RESEARCH_LIST_SECTIONS)[number];

export const RESEARCH_SECTION_LABELS: Record<ResearchListSection, string> = {
  departments: "Departments",
  laboratories: "Laboratories",
  programs: "Research Programs",
  projects: "Research Projects",
  researchers: "Researchers",
  publications: "Publications",
  resources: "Scientific Resources",
  technologies: "Technology & Innovation",
  ip: "Intellectual Property",
  partnerships: "Partnerships",
  opportunities: "Research Opportunities",
  impact: "Research Impact",
};

function parseImpactConfig(row: ResearchHubContent | null): ImpactConfig {
  const raw = row?.impact_config;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { metrics: DEFAULT_IMPACT_METRICS, show_zero: false };
  }
  const record = raw as Record<string, unknown>;
  const configured = Array.isArray(record.metrics)
    ? record.metrics.flatMap((metric): ImpactMetricConfig[] => {
        if (!metric || typeof metric !== "object") return [];
        const item = metric as Record<string, unknown>;
        if (typeof item.key !== "string" || typeof item.label !== "string") return [];
        return [{ key: item.key, label: item.label, enabled: item.enabled !== false }];
      })
    : [];
  return {
    metrics: configured.length > 0 ? configured : DEFAULT_IMPACT_METRICS,
    show_zero: record.show_zero === true,
  };
}

function parseNavigation(row: ResearchHubContent | null): ResearchNavigation {
  const raw = row?.content;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return DEFAULT_NAVIGATION;
  const record = raw as Record<string, unknown>;
  const parseLinks = (value: unknown): ResearchLink[] =>
    Array.isArray(value)
      ? value.flatMap((link): ResearchLink[] => {
          if (!link || typeof link !== "object") return [];
          const item = link as Record<string, unknown>;
          if (typeof item.label !== "string" || typeof item.href !== "string") return [];
          return [
            {
              label: item.label,
              href: item.href,
              description: typeof item.description === "string" ? item.description : undefined,
            },
          ];
        })
      : [];
  const links = parseLinks(record.links);
  return {
    links: links.length > 0 ? links : DEFAULT_NAVIGATION.links,
    opportunities: parseLinks(record.opportunities),
  };
}

function orderByFeatured<T extends { id: string | null }>(rows: T[], featuredIds: string[]): T[] {
  if (featuredIds.length === 0) return rows;
  const position = new Map(featuredIds.map((id, index) => [id, index]));
  return [...rows].sort((a, b) => {
    const aPosition = position.get(a.id ?? "");
    const bPosition = position.get(b.id ?? "");
    if (aPosition === undefined && bPosition === undefined) return 0;
    if (aPosition === undefined) return 1;
    if (bPosition === undefined) return -1;
    return aPosition - bPosition;
  });
}

async function fetchResearchLanding(): Promise<ResearchLanding> {
  const empty: ResearchLanding = {
    sections: Object.fromEntries(
      RESEARCH_SECTION_KEYS.map((key) => [key, null]),
    ) as Record<ResearchSectionKey, ResearchHubContent | null>,
    seo: null,
    departments: [],
    laboratories: [],
    programs: [],
    projects: [],
    researchers: [],
    publications: [],
    resources: [],
    technologies: [],
    intellectualProperty: [],
    partnerships: [],
    impact: [],
    impactConfig: { metrics: DEFAULT_IMPACT_METRICS, show_zero: false },
    navigation: DEFAULT_NAVIGATION,
  };
  const supabase = createPublicClient();
  if (!supabase) return empty;

  const [
    hubResult,
    departmentsResult,
    laboratoriesResult,
    programsResult,
    projectsResult,
    researchersResult,
    publicationsResult,
    resourcesResult,
    technologiesResult,
    ipResult,
    partnershipsResult,
    impactResult,
  ] = await Promise.all([
    supabase.from("research_hub_content").select("*").order("display_order"),
    supabase
      .from("v_research_departments")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_laboratories")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_programs")
      .select("*")
      .order("featured", { ascending: false })
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_projects")
      .select("*")
      .order("flagship", { ascending: false })
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_researchers")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_publications")
      .select("*")
      .order("published_year", { ascending: false })
      .order("published_at", { ascending: false }),
    supabase
      .from("v_research_resources")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase
      .from("v_research_technologies")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase.from("v_research_ip").select("*").order("display_order").order("title"),
    supabase
      .from("v_research_partnerships")
      .select("*")
      .order("display_order")
      .order("name"),
    supabase.from("mv_research_impact").select("*"),
  ]);

  const sections = { ...empty.sections };
  for (const row of hubResult.data ?? []) {
    sections[row.section_key as ResearchSectionKey] = row;
  }
  const institute = sections.institute;
  const featuredDepartments = orderByFeatured(
    departmentsResult.data ?? [],
    institute?.featured_department_ids ?? [],
  );
  const featuredLaboratories = orderByFeatured(
    laboratoriesResult.data ?? [],
    institute?.featured_laboratory_ids ?? [],
  );
  const featuredPrograms = orderByFeatured(
    programsResult.data ?? [],
    institute?.featured_program_ids ?? [],
  );
  const featuredProjects = orderByFeatured(
    projectsResult.data ?? [],
    institute?.featured_project_ids ?? [],
  );
  const featuredResearchers = orderByFeatured(
    researchersResult.data ?? [],
    institute?.featured_researcher_ids ?? [],
  );
  const featuredPublications = orderByFeatured(
    publicationsResult.data ?? [],
    institute?.featured_publication_ids ?? [],
  );

  return {
    ...empty,
    sections,
    departments: featuredDepartments,
    laboratories: featuredLaboratories,
    programs: featuredPrograms,
    projects: featuredProjects,
    researchers: featuredResearchers,
    publications: featuredPublications,
    resources: resourcesResult.data ?? [],
    technologies: technologiesResult.data ?? [],
    intellectualProperty: ipResult.data ?? [],
    partnerships: partnershipsResult.data ?? [],
    impact: impactResult.data ?? [],
    impactConfig: parseImpactConfig(sections.impact),
    navigation: parseNavigation(sections.navigation),
  };
}

export const getResearchLanding = unstable_cache(
  fetchResearchLanding,
  ["research-landing"],
  { revalidate: CACHE_SECONDS, tags: ["research", "nav"] },
);

async function fetchResearchSeo(): Promise<SeoMeta | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("seo_meta")
    .select("*")
    .eq("content_type", "research_hub")
    .maybeSingle();
  return data ?? null;
}

export const getResearchSeo = unstable_cache(fetchResearchSeo, ["research-seo"], {
  revalidate: CACHE_SECONDS,
  tags: ["research"],
});

export type ResearchPublicationFilters = {
  q?: string;
  department?: string;
  laboratory?: string;
  area?: string;
  year?: string;
  type?: string;
  author?: string;
};

async function fetchResearchPublicationSearch(
  filters: ResearchPublicationFilters,
): Promise<ResearchPublicationSearch[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("search_research_publications", {
    p_q: filters.q || undefined,
    p_department: filters.department || undefined,
    p_laboratory: filters.laboratory || undefined,
    p_area: filters.area || undefined,
    p_year: filters.year ? Number(filters.year) : undefined,
    p_type: filters.type || undefined,
    p_author: filters.author || undefined,
  });
  if (error) {
    console.error("search_research_publications failed", error.message);
    return [];
  }
  return data ?? [];
}

export const getResearchPublicationSearch = unstable_cache(
  fetchResearchPublicationSearch,
  ["research-publication-search"],
  { revalidate: CACHE_SECONDS, tags: ["research"] },
);

async function fetchResearchPublications(): Promise<ResearchPublication[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("v_research_publications")
    .select("*")
    .order("published_year", { ascending: false })
    .order("published_at", { ascending: false });
  return data ?? [];
}

export const getResearchPublications = unstable_cache(
  fetchResearchPublications,
  ["research-publications"],
  { revalidate: CACHE_SECONDS, tags: ["research"] },
);

export type ResearchListRow =
  | ResearchDepartment
  | ResearchLaboratory
  | ResearchProgram
  | ResearchProject
  | Researcher
  | ResearchResource
  | ResearchTechnology
  | ResearchIp
  | ResearchPartnership;

type ResearchListSectionData = Exclude<ResearchListSection, "publications" | "impact" | "opportunities">;

async function fetchResearchList(section: ResearchListSectionData): Promise<ResearchListRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  switch (section) {
    case "departments":
      return (await supabase.from("v_research_departments").select("*").order("display_order").order("name")).data ?? [];
    case "laboratories":
      return (await supabase.from("v_research_laboratories").select("*").order("display_order").order("name")).data ?? [];
    case "programs":
      return (await supabase.from("v_research_programs").select("*").order("featured", { ascending: false }).order("display_order")).data ?? [];
    case "projects":
      return (await supabase.from("v_research_projects").select("*").order("flagship", { ascending: false }).order("display_order")).data ?? [];
    case "researchers":
      return (await supabase.from("v_research_researchers").select("*").order("display_order").order("name")).data ?? [];
    case "resources":
      return (await supabase.from("v_research_resources").select("*").order("display_order").order("name")).data ?? [];
    case "technologies":
      return (await supabase.from("v_research_technologies").select("*").order("display_order").order("name")).data ?? [];
    case "ip":
      return (await supabase.from("v_research_ip").select("*").order("display_order").order("title")).data ?? [];
    case "partnerships":
      return (await supabase.from("v_research_partnerships").select("*").order("display_order").order("name")).data ?? [];
  }
}

export const getResearchList = unstable_cache(fetchResearchList, ["research-list"], {
  revalidate: CACHE_SECONDS,
  tags: ["research"],
});

async function fetchResearchImpact(): Promise<{ rows: ResearchImpact[]; config: ImpactConfig }> {
  const supabase = createPublicClient();
  if (!supabase) return { rows: [], config: { metrics: DEFAULT_IMPACT_METRICS, show_zero: false } };
  const [impactResult, hubResult] = await Promise.all([
    supabase.from("mv_research_impact").select("*"),
    supabase.from("research_hub_content").select("*").eq("section_key", "impact").maybeSingle(),
  ]);
  return {
    rows: impactResult.data ?? [],
    config: parseImpactConfig(hubResult.data),
  };
}

export const getResearchImpact = unstable_cache(fetchResearchImpact, ["research-impact"], {
  revalidate: CACHE_SECONDS,
  tags: ["research"],
});

export type ResearchSitemapRow = {
  url: string;
  lastModified: string;
  changeFrequency: "weekly" | "monthly";
  priority: number;
};

async function fetchResearchSitemapRows(): Promise<ResearchSitemapRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("research_hub_content")
    .select("updated_at")
    .order("updated_at", { ascending: false })
    .limit(1);
  const lastModified = data?.[0]?.updated_at ?? new Date().toISOString();
  return [
    { url: "/research", lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: "/research/iird", lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: "/research/iird/about", lastModified, changeFrequency: "monthly", priority: 0.6 },
    ...RESEARCH_LIST_SECTIONS.map((section) => ({
      url: `/research/${section}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}

export const getResearchSitemapRows = unstable_cache(
  fetchResearchSitemapRows,
  ["research-sitemap"],
  { revalidate: CACHE_SECONDS, tags: ["research"] },
);

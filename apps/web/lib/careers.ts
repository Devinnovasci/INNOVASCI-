/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { createClient } from "@supabase/supabase-js";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };

export const CAREER_SECTION_ORDER = [
  "hero",
  "why",
  "career_areas",
  "open_positions",
  "research_opportunities",
  "internships_fellowships",
  "platforms",
  "branches",
  "life",
  "people",
  "talent_community",
  "benefits",
  "contact",
] as const;

export type CareerSection = { id: string; type: string; position: number; data: Record<string, unknown>; status: string };
export type CareerArea = { id: string; slug: string; name: string; description: string | null; displayOrder: number };
export type Job = {
  id: string; slug: string; title: string; listingKind: string; branchId: string; branchName: string; branchSlug: string;
  departmentName: string | null; careerAreaId: string; careerAreaName: string; careerAreaSlug: string;
  locationLabel: string | null; employmentType: string; workMode: string; experienceLevel: string;
  shortDescription: string | null; fullDescription: string | null; responsibilities: string | null;
  requiredQualifications: string | null; preferredQualifications: string | null; technicalSkills: string[]; scientificSkills: string[];
  whatYoullBuild: string | null; whoYoullWorkWith: string | null; reportingStructure: string | null; applicationRequirements: string | null;
  compensationText: string | null; salaryVisibility: boolean; applicationDeadline: string | null; assessmentPipelineId: string | null;
  featured: boolean; displayOrder: number; publishedAt: string | null; isOpen: boolean; platformNames: string[]; platformSlugs: string[];
};
export type JobQuestion = { id: string; prompt: string; required: boolean; maxLength: number };
export type CareerPerson = { id: string; name: string; roleTitle: string | null; peopleGroup: string; expertise: string | null; linkedinUrl: string | null; websiteUrl: string | null; researcherId: string | null };
export type LifeItem = { id: string; groupKey: string; title: string; body: string | null; mediaId: string | null };
export type CareerBenefit = { id: string; label: string; description: string | null };
export type CareerCounts = { open_positions: number; research_opportunities: number; internship_programs: number };

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } }) as unknown as LooseClient;
}

async function rows(supabase: LooseClient, table: string, apply?: (query: any) => any): Promise<Row[]> {
  let query = supabase.from(table).select("*");
  if (apply) query = apply(query);
  const { data, error } = await query;
  if (error) { console.error(`careers query ${table} failed`, error.message); return []; }
  return (data ?? []) as Row[];
}

function job(row: Row, platforms: Row[] = []): Job {
  const links = platforms.filter((item) => item.job_id === row.id);
  return {
    id: String(row.id), slug: String(row.slug), title: String(row.title), listingKind: String(row.listing_kind),
    branchId: String(row.branch_id), branchName: String(row.branch_name), branchSlug: String(row.branch_slug),
    departmentName: row.department_name ?? null, careerAreaId: String(row.career_area_id), careerAreaName: String(row.career_area_name),
    careerAreaSlug: String(row.career_area_slug), locationLabel: row.location_label ?? null, employmentType: String(row.employment_type),
    workMode: String(row.work_mode), experienceLevel: String(row.experience_level), shortDescription: row.short_description ?? null,
    fullDescription: row.full_description ?? null, responsibilities: row.responsibilities ?? null, requiredQualifications: row.required_qualifications ?? null,
    preferredQualifications: row.preferred_qualifications ?? null, technicalSkills: row.technical_skills ?? [], scientificSkills: row.scientific_skills ?? [],
    whatYoullBuild: row.what_youll_build ?? null, whoYoullWorkWith: row.who_youll_work_with ?? null, reportingStructure: row.reporting_structure ?? null,
    applicationRequirements: row.application_requirements ?? null, compensationText: row.compensation_text ?? null, salaryVisibility: Boolean(row.salary_visibility),
    applicationDeadline: row.application_deadline ?? null, assessmentPipelineId: row.assessment_pipeline_id ?? null, featured: Boolean(row.featured),
    displayOrder: Number(row.display_order ?? 0), publishedAt: row.published_at ?? null, isOpen: Boolean(row.is_open),
    platformNames: links.map((item) => String(item.platform_name)), platformSlugs: links.map((item) => String(item.platform_slug)),
  };
}

export async function getCareerCounts(): Promise<CareerCounts> {
  const supabase = client();
  if (!supabase) return { open_positions: 0, research_opportunities: 0, internship_programs: 0 };
  const { data } = await supabase.rpc("public_careers_counts");
  const row = Array.isArray(data) ? data[0] : data;
  return { open_positions: Number(row?.open_positions ?? 0), research_opportunities: Number(row?.research_opportunities ?? 0), internship_programs: Number(row?.internship_programs ?? 0) };
}

export async function getCareersLanding(): Promise<{
  page: Row | null; sections: CareerSection[]; areas: CareerArea[]; jobs: Job[]; platforms: Row[]; branches: Array<{ slug: string; name: string; count: number }>; life: LifeItem[]; people: CareerPerson[]; benefits: CareerBenefit[];
}> {
  const supabase = client();
  if (!supabase) return { page: null, sections: [], areas: [], jobs: [], platforms: [], branches: [], life: [], people: [], benefits: [] };
  const [pages, sections, areaRows, jobRows, platformRows, lifeRows, peopleRows, benefitRows] = await Promise.all([
    rows(supabase, "pages", (q) => q.eq("slug", "careers").eq("status", "published").eq("is_visible", true).limit(1)),
    rows(supabase, "page_sections", (q) => q.order("position")),
    rows(supabase, "v_public_career_areas", (q) => q.order("display_order")),
    rows(supabase, "v_public_jobs", (q) => q.order("featured", { ascending: false }).order("published_at", { ascending: false })),
    rows(supabase, "v_public_job_platforms", (q) => q.order("platform_name")),
    rows(supabase, "life_items", (q) => q.eq("status", "published").order("display_order")),
    rows(supabase, "team_profiles", (q) => q.eq("status", "published").eq("consented_public", true).order("display_order")),
    rows(supabase, "career_benefits", (q) => q.eq("status", "published").order("display_order")),
  ]);
  const page = pages[0] ?? null;
  const pageSections = page ? sections.filter((section) => section.page_id === page.id) : [];
  const jobs = jobRows.map((row) => job(row, platformRows));
  const platformMap = new Map<string, Row>();
  for (const item of platformRows) platformMap.set(String(item.platform_slug), item);
  const branches: Array<{ slug: string; name: string; count: number }> = [...new Map(jobs.map((item) => [item.branchSlug, { slug: item.branchSlug, name: item.branchName, count: jobs.filter((jobItem) => jobItem.branchSlug === item.branchSlug).length }])).values()];
  return {
    page,
    sections: pageSections.map((section) => ({ id: String(section.id), type: String(section.type), position: Number(section.position), data: section.data ?? {}, status: String(section.status) })),
    areas: areaRows.map((row) => ({ id: String(row.id), slug: String(row.slug), name: String(row.name), description: row.description ?? null, displayOrder: Number(row.display_order ?? 0) })),
    jobs,
    platforms: [...platformMap.values()],
    branches,
    life: lifeRows.map((row) => ({ id: String(row.id), groupKey: String(row.group_key), title: String(row.title), body: row.body ?? null, mediaId: row.media_id ?? null })),
    people: peopleRows.map((row) => ({ id: String(row.id), name: String(row.name ?? "Researcher"), roleTitle: row.role_title ?? null, peopleGroup: String(row.people_group), expertise: row.expertise ?? null, linkedinUrl: row.linkedin_url ?? null, websiteUrl: row.website_url ?? null, researcherId: row.researcher_id ?? null })),
    benefits: benefitRows.map((row) => ({ id: String(row.id), label: String(row.label), description: row.description ?? null })),
  };
}

export async function searchJobs(filters: { q?: string; department?: string; area?: string; location?: string; employment?: string; experience?: string; mode?: string; branch?: string; platform?: string; listing?: string; page?: number }) {
  const supabase = client();
  if (!supabase) return { jobs: [] as Job[], total: 0, page: 1, pages: 0, options: { departments: [] as string[], areas: [] as CareerArea[], locations: [] as string[], employment: [] as string[], experience: [] as string[], modes: [] as string[], branches: [] as Array<{ slug: string; name: string }>, platforms: [] as Array<{ slug: string; name: string }> } };
  const [jobRows, platformRows, areaRows] = await Promise.all([
    rows(supabase, "v_public_jobs", (q) => q.eq("is_open", true).order("featured", { ascending: false }).order("published_at", { ascending: false })),
    rows(supabase, "v_public_job_platforms", (q) => q.order("platform_name")),
    rows(supabase, "v_public_career_areas", (q) => q.order("display_order")),
  ]);
  const all = jobRows.map((row) => job(row, platformRows));
  const query = (filters.q ?? "").toLowerCase();
  const filtered = all.filter((item) => {
    if (query && !`${item.title} ${item.shortDescription ?? ""} ${item.technicalSkills.join(" ")} ${item.scientificSkills.join(" ")}`.toLowerCase().includes(query)) return false;
    if (filters.department && item.departmentName !== filters.department) return false;
    if (filters.area && item.careerAreaSlug !== filters.area) return false;
    if (filters.location && item.locationLabel !== filters.location) return false;
    if (filters.employment && item.employmentType !== filters.employment) return false;
    if (filters.experience && item.experienceLevel !== filters.experience) return false;
    if (filters.mode && item.workMode !== filters.mode) return false;
    if (filters.branch && item.branchSlug !== filters.branch) return false;
    if (filters.platform && !item.platformSlugs.includes(filters.platform)) return false;
    if (filters.listing && item.listingKind !== filters.listing) return false;
    return true;
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.min(Math.max(1, filters.page ?? 1), pages);
  return {
    jobs: filtered.slice((page - 1) * 12, page * 12), total: filtered.length, page, pages,
    options: {
      departments: [...new Set(all.map((item) => item.departmentName).filter((value): value is string => Boolean(value)))].sort(),
      areas: areaRows.map((row) => ({ id: String(row.id), slug: String(row.slug), name: String(row.name), description: row.description ?? null, displayOrder: Number(row.display_order ?? 0) })),
      locations: [...new Set(all.map((item) => item.locationLabel).filter((value): value is string => Boolean(value)))].sort(),
      employment: [...new Set(all.map((item) => item.employmentType))].sort(),
      experience: [...new Set(all.map((item) => item.experienceLevel))].sort(),
      modes: [...new Set(all.map((item) => item.workMode))].sort(),
      branches: [...new Map(all.map((item) => [item.branchSlug, { slug: item.branchSlug, name: item.branchName }])).values()],
      platforms: [...new Map(all.flatMap((item) => item.platformSlugs.map((slug, index) => [slug, { slug, name: item.platformNames[index] ?? slug }]))).values()],
    },
  };
}

export async function getJob(slug: string): Promise<{ job: Job; questions: JobQuestion[]; related: Job[] } | null> {
  const supabase = client();
  if (!supabase) return null;
  const [jobRows, platformRows] = await Promise.all([
    rows(supabase, "v_public_jobs", (q) => q.eq("slug", slug).limit(1)),
    rows(supabase, "v_public_job_platforms", (q) => q.order("platform_name")),
  ]);
  if (!jobRows[0]) return null;
  const item = job(jobRows[0], platformRows);
  const [questionRows, relatedRows] = await Promise.all([
    rows(supabase, "v_public_application_questions", (q) => q.eq("job_id", item.id).order("position")),
    rows(supabase, "v_public_jobs", (q) => q.eq("is_open", true).neq("id", item.id).order("published_at", { ascending: false }).limit(20)),
  ]);
  const related = relatedRows.map((row) => job(row, platformRows)).filter((row) => row.careerAreaId === item.careerAreaId || row.platformSlugs.some((platform) => item.platformSlugs.includes(platform))).slice(0, 3);
  return { job: item, questions: questionRows.map((row) => ({ id: String(row.id), prompt: String(row.prompt), required: Boolean(row.required), maxLength: Number(row.max_length) })), related };
}

export async function getPeople(): Promise<CareerPerson[]> {
  const supabase = client();
  if (!supabase) return [];
  const data = await rows(supabase, "team_profiles", (q) => q.eq("status", "published").eq("consented_public", true).order("display_order"));
  return data.map((row) => ({ id: String(row.id), name: String(row.name ?? "Researcher"), roleTitle: row.role_title ?? null, peopleGroup: String(row.people_group), expertise: row.expertise ?? null, linkedinUrl: row.linkedin_url ?? null, websiteUrl: row.website_url ?? null, researcherId: row.researcher_id ?? null }));
}

export async function getCareerSitemapRows() {
  const supabase = client();
  const now = new Date().toISOString();
  const base = ["/careers", "/careers/jobs", "/careers/research", "/careers/internships-fellowships", "/careers/life-at-innovasci", "/careers/people", "/careers/talent-community"].map((url) => ({ url, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }));
  if (!supabase) return base;
  const jobs = await rows(supabase, "v_public_jobs", (q) => q.eq("is_open", true).select("slug,published_at"));
  return [...base, ...jobs.map((row) => ({ url: `/careers/jobs/${row.slug}`, lastModified: row.published_at ?? now, changeFrequency: "weekly" as const, priority: 0.6 }))];
}

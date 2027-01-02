"use server";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidateWebAfterResponse } from "@/lib/web-service";

type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };
const PATH = "/careers";

function text(form: FormData, key: string): string { const value = form.get(key); return typeof value === "string" ? value.trim() : ""; }
function nullable(form: FormData, key: string): string | null { const value = text(form, key); return value === "" ? null : value; }
function number(form: FormData, key: string, fallback = 0): number { const parsed = Number.parseInt(text(form, key), 10); return Number.isFinite(parsed) ? parsed : fallback; }
function checked(form: FormData, key: string): boolean { return form.get(key) === "on" || form.get(key) === "true"; }
function fail(message: string): never { redirect(`${PATH}?error=${encodeURIComponent(message)}`); }
function done(message: string): never { redirect(`${PATH}?ok=${encodeURIComponent(message)}`); }
async function refresh() {
  const paths = ["/careers", "/careers/jobs", "/careers/research", "/careers/people", "/careers/life-at-innovasci", "/careers/talent-community"];
  for (const path of paths) revalidatePath(path);
  revalidateWebAfterResponse(["careers", "nav", "home"], [...paths, "/"]);
}

export async function saveCareerArea(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can manage career areas");
  const id = text(form, "id");
  const payload = { slug: text(form, "slug"), name: text(form, "name"), description: nullable(form, "description"), display_order: number(form, "display_order"), status: text(form, "status") || "draft" };
  if (!payload.slug || !payload.name) fail("Slug and name are required");
  const result = id ? await (supabase as unknown as LooseClient).from("career_areas").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("career_areas").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Career area updated" : "Career area created");
}

export async function saveJob(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = {
    slug: text(form, "slug"), title: text(form, "title"), listing_kind: text(form, "listing_kind") || "job",
    branch_id: text(form, "branch_id"), department_id: nullable(form, "department_id"), pharma_function_id: nullable(form, "pharma_function_id"),
    career_area_id: text(form, "career_area_id"), location_id: nullable(form, "location_id"), employment_type: text(form, "employment_type"),
    work_mode: text(form, "work_mode"), experience_level: text(form, "experience_level"), short_description: nullable(form, "short_description"),
    full_description: nullable(form, "full_description"), responsibilities: nullable(form, "responsibilities"), required_qualifications: nullable(form, "required_qualifications"),
    preferred_qualifications: nullable(form, "preferred_qualifications"), technical_skills: text(form, "technical_skills").split(",").map((item) => item.trim()).filter(Boolean),
    scientific_skills: text(form, "scientific_skills").split(",").map((item) => item.trim()).filter(Boolean), what_youll_build: nullable(form, "what_youll_build"),
    who_youll_work_with: nullable(form, "who_youll_work_with"), reporting_structure: nullable(form, "reporting_structure"), application_requirements: nullable(form, "application_requirements"),
    salary_visibility: checked(form, "salary_visibility"), compensation_text: nullable(form, "compensation_text"), compensation_confirmed_by: checked(form, "salary_visibility") ? (await requireAdmin()).user.id : null,
    application_deadline: nullable(form, "application_deadline"), assessment_pipeline_id: nullable(form, "assessment_pipeline_id"), featured: checked(form, "featured"),
    display_order: number(form, "display_order"), status: text(form, "status") || "draft",
  };
  if (!payload.slug || !payload.title || !payload.branch_id || !payload.career_area_id) fail("Slug, title, branch and career area are required");
  if (payload.status === "published" && !payload.assessment_pipeline_id) fail("A published job requires an assessment pipeline");
  const result = id ? await (supabase as unknown as LooseClient).from("jobs").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("jobs").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Job updated" : "Job created");
}

export async function setJobPublication(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can publish a job");
  const id = text(form, "id");
  const publish = text(form, "action") === "publish";
  if (publish) {
    const approval = await (supabase as unknown as LooseClient).from("publish_approvals").upsert({ content_type: "job", content_id: id, required_signoff_role: "super_admin", status: "approved", approved_by: user.id, approved_at: new Date().toISOString(), notes: "Approved in CMS" }, { onConflict: "content_type,content_id,required_signoff_role" });
    if (approval.error) fail(approval.error.message);
  }
  const result = await (supabase as unknown as LooseClient).from("jobs").update({ status: publish ? "published" : "draft", published_at: publish ? new Date().toISOString() : null }).eq("id", id);
  if (result.error) fail(result.error.message);
  await refresh();
  done(publish ? "Job published" : "Job unpublished");
}

export async function saveAssessmentPipeline(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const id = text(form, "id");
  const payload = { name: text(form, "name"), description: nullable(form, "description"), status: text(form, "status") || "draft" };
  if (!payload.name) fail("Pipeline name is required");
  const result = id ? await (supabase as unknown as LooseClient).from("assessment_pipelines").update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from("assessment_pipelines").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Assessment pipeline updated" : "Assessment pipeline created");
}

export async function saveAssessmentStage(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const payload = { pipeline_id: text(form, "pipeline_id"), position: number(form, "position", 1), label: text(form, "label"), stage_type: text(form, "stage_type") };
  if (!payload.pipeline_id || !payload.label) fail("Pipeline and stage label are required");
  const result = await (supabase as unknown as LooseClient).from("assessment_stages").insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done("Assessment stage created");
}

export async function saveCareerContent(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const table = text(form, "table");
  if (!["career_benefits", "life_items", "team_profiles"].includes(table)) fail("Unsupported content type");
  const payload: Record<string, unknown> = { status: text(form, "status") || "draft" };
  if (table === "career_benefits") Object.assign(payload, { label: text(form, "label"), description: nullable(form, "description"), display_order: number(form, "display_order") });
  if (table === "life_items") Object.assign(payload, { group_key: text(form, "group_key"), title: text(form, "title"), body: nullable(form, "body"), display_order: number(form, "display_order") });
  if (table === "team_profiles") Object.assign(payload, { name: text(form, "name"), role_title: nullable(form, "role_title"), people_group: text(form, "people_group"), expertise: nullable(form, "expertise"), linkedin_url: nullable(form, "linkedin_url"), website_url: nullable(form, "website_url"), consented_public: checked(form, "consented_public"), consent_recorded_at: checked(form, "consented_public") ? new Date().toISOString() : null, display_order: number(form, "display_order") });
  const id = text(form, "id");
  const result = id ? await (supabase as unknown as LooseClient).from(table).update(payload).eq("id", id) : await (supabase as unknown as LooseClient).from(table).insert(payload);
  if (result.error) fail(result.error.message);
  await refresh();
  done(id ? "Careers content updated" : "Careers content created");
}

export async function addJobReviewer(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("Only a Super Admin can assign reviewers");
  const result = await (supabase as unknown as LooseClient).from("job_reviewers").insert({ job_id: text(form, "job_id"), profile_id: text(form, "profile_id"), granted_by: user.id });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Reviewer assigned");
}

export async function advanceApplication(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (!["super_admin", "content_admin"].includes(profile.role)) fail("This action needs a reviewer role");
  const result = await (supabase as unknown as LooseClient).rpc("advance_application", { p_app: text(form, "id"), p_to: text(form, "status"), p_note: nullable(form, "note") });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Application advanced");
}

export async function saveJobQuestion(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin" && profile.role !== "content_admin") fail("This action needs a content role");
  const result = await (supabase as unknown as LooseClient).from("application_questions").insert({ job_id: text(form, "job_id"), position: number(form, "position", 1), prompt: text(form, "prompt"), required: checked(form, "required"), max_length: number(form, "max_length", 2000) });
  if (result.error) fail(result.error.message);
  await refresh();
  done("Application question created");
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type { Database };
export type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TableInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TableUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Views<T extends keyof PublicSchema["Views"]> = PublicSchema["Views"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export type Platform = Tables<"platforms">;
export type PlatformCategory = Tables<"platform_categories">;
export type PlatformCapability = Tables<"platform_capabilities">;
export type PlatformComponent = Tables<"platform_components">;
export type PlatformRelationship = Tables<"platform_relationships">;
export type PlatformTechnologyLink = Tables<"platform_technology_links">;
export type Branch = Tables<"branches">;
export type BranchCategory = Tables<"branch_categories">;
export type BranchMedia = Tables<"branch_media">;
export type BranchEvent = Tables<"branch_events">;
export type RouteRegistry = Tables<"routes_registry">;
export type PublicBranch = Views<"v_public_branches">;
export type Pipeline = Tables<"pipelines">;
export type PipelineStageTemplate = Tables<"pipeline_stage_templates">;
export type PipelineStage = Tables<"pipeline_stage_template_stages">;
export type Program = Tables<"programs">;
export type ProgramMilestone = Tables<"program_milestones">;
export type ProgramLink = Tables<"program_links">;
export type PublicPipeline = Views<"v_public_pipelines">;
export type PublicProgram = Views<"v_public_programs">;
export type PipelineSummary =
  Database["public"]["Functions"]["public_pipeline_summary"]["Returns"][number];
export type ProgramSearchResult =
  Database["public"]["Functions"]["search_programs"]["Returns"][number];
export type SeoMeta = Tables<"seo_meta">;
export type Page = Tables<"pages">;
export type PageSection = Tables<"page_sections">;
export type Profile = Tables<"profiles">;
export type PlatformView = Tables<"platform_views">;

export type PublicClient = SupabaseClient<Database>;

export function createPublicClient(): PublicClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type ResearchHubContent = Tables<"research_hub_content">;
export type ResearchDepartment = Views<"v_research_departments">;
export type ResearchLaboratory = Views<"v_research_laboratories">;
export type ResearchProgram = Views<"v_research_programs">;
export type ResearchProject = Views<"v_research_projects">;
export type Researcher = Views<"v_research_researchers">;
export type ResearchPublication = Views<"v_research_publications">;
export type ResearchResource = Views<"v_research_resources">;
export type ResearchTechnology = Views<"v_research_technologies">;
export type ResearchIp = Views<"v_research_ip">;
export type ResearchPartnership = Views<"v_research_partnerships">;
export type ResearchImpact = Views<"mv_research_impact">;
export type ResearchPublicationSearch =
  Database["public"]["Functions"]["search_research_publications"]["Returns"][number];

export type ContentCategory = Tables<"content_categories">;
export type Author = Tables<"authors">;
export type ContentItem = Tables<"content_items">;
export type ContentRelation = Tables<"content_relations">;
export type MediaCoverageItem = Tables<"media_coverage_items">;
export type EventItem = Tables<"event_items">;
export type PressResourceFile = Tables<"press_resource_files">;
export type PublicationMediaPresentation = Tables<"publication_media_presentation">;
export type ApprovalScope = Tables<"approval_scopes">;
export type ApprovalMatrix = Tables<"approval_matrix">;
export type NewsletterSubscriber = Tables<"newsletter_subscribers">;
export type MediaContent = Views<"v_media_content">;
export type MediaPublication = Views<"v_media_publications">;
export type MediaEvent = Views<"v_media_events">;
export type MediaCoverage = Views<"v_media_coverage">;
export type MediaPressResource = Views<"v_media_press_resources">;
export type MediaRelation = Views<"v_media_relations">;
export type MediaSearchResult =
  Database["public"]["Functions"]["search_media"]["Returns"][number];

export * from "./about-content";

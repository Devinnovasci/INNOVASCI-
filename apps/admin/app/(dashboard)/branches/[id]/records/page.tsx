/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link } from "@/app/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_STATUSES } from "@/lib/constants";
import { Notice, secondaryButtonClass } from "@/app/ui";
import { RecordSection, type RecordSectionConfig } from "./record-form";

export const metadata = { title: "Structured records" };

type Row = Record<string, unknown>;

const STATUS_OPTIONS = ["draft", "in_review", "approved", "published", "archived"];
const STAGE_OPTIONS = ["discovery", "candidate", "preclinical", "phase_1", "phase_2", "phase_3", "regulatory", "approved"];

function options(rows: Row[], label: (row: Row) => string) {
  return rows.map((row) => ({ value: String(row.id), label: label(row) }));
}

function projectOptions(rows: Row[]) {
  return options(rows, (row) => String(row.name));
}

function configFor(slug: string, ctx: { departments: Row[]; projects: Row[]; laboratories: Row[]; programs: Row[]; researchers: Row[]; assets: Row[]; lines: Row[]; teams: Row[]; nodes: Row[]; pharmaHandoffs?: Row[] }): RecordSectionConfig[] {
  const departmentOptions = options(ctx.departments, (row) => String(row.name));
  const projectOpts = projectOptions(ctx.projects);
  const laboratoryOptions = options(ctx.laboratories, (row) => String(row.name));
  const programOptions = options(ctx.programs, (row) => String(row.name));
  const assetOptions = options(ctx.assets, (row) => String(row.name));
  const lineOptions = options(ctx.lines, (row) => String(row.name));
  const nodeOptions = options(ctx.nodes, (row) => String(row.label));
  const pharmaHandoffOptions = options(ctx.pharmaHandoffs ?? [], (row) => String(row.package_summary ?? row.id));

  if (slug === "innova-sci-pharmaceuticals") {
    return [
      {
        table: "pharma_assets",
        title: "Pipeline assets",
        description: "An asset is public only when its stage and confirmation date are set and a Super Admin publishes it.",
        fields: [
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "program_name", label: "Program" },
          { name: "therapeutic_area", label: "Therapeutic area" },
          { name: "modality", label: "Modality" },
          { name: "target", label: "Target" },
          { name: "indication", label: "Indication" },
          { name: "provenance", label: "Provenance", kind: "select", options: ["institute_handoff", "external_license_in", "external_acquisition", "external_co_development"].map((value) => ({ value, label: value.replace(/_/g, " ") })) },
          { name: "handoff_id", label: "Institute handoff", kind: "select", options: pharmaHandoffOptions },
          { name: "confirmed_stage", label: "Confirmed stage", kind: "select", options: STAGE_OPTIONS.map((value) => ({ value, label: value.replace(/_/g, " ") })) },
          { name: "stage_confirmed_at", label: "Stage confirmed on", kind: "date" },
          { name: "featured", label: "Featured", kind: "checkbox" },
          { name: "display_order", label: "Order", kind: "number" },
        ],
      },
      {
        table: "pharma_products",
        title: "Commercial products",
        description: "A product needs a commercial confirmation date before publication.",
        fields: [
          { name: "asset_id", label: "Asset", kind: "select", options: assetOptions, required: true },
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "indication", label: "Indication" },
          { name: "development_history", label: "Development history", kind: "textarea" },
          { name: "commercial_confirmed_at", label: "Commercial confirmation", kind: "date" },
        ],
      },
      {
        table: "pharma_partnerships",
        title: "Partners",
        description: "A named partner is public only with written public consent.",
        fields: [
          { name: "partner_name", label: "Partner name", required: true },
          { name: "partnership_type", label: "Type", kind: "select", options: ["license_in", "license_out", "co_development", "acquisition", "strategic", "academic"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
          { name: "public_consent", label: "Public consent recorded", kind: "checkbox" },
        ],
      },
      {
        table: "pharma_regulatory_milestones",
        title: "Regulatory milestones",
        description: "Milestones are claims. Publish only after the authority and status are confirmed.",
        fields: [
          { name: "asset_id", label: "Asset", kind: "select", options: assetOptions, required: true },
          { name: "milestone_type", label: "Milestone", required: true },
          { name: "authority", label: "Authority", required: true },
          { name: "milestone_status", label: "Status", kind: "select", options: ["planned", "submitted", "under_review", "completed", "withdrawn"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
          { name: "milestone_date", label: "Date", kind: "date" },
          { name: "is_approval", label: "This is an approval", kind: "checkbox" },
        ],
      },
      {
        table: "pharma_development_handoffs",
        title: "Development handoffs",
        description: "A handoff needs an approver before it can be published.",
        fields: [
          { name: "source_project_id", label: "Source project", kind: "select", options: projectOpts, required: true },
          { name: "handoff_route", label: "Route", kind: "select", options: ["internal", "license", "co_develop"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
          { name: "package_summary", label: "Package summary", kind: "textarea" },
        ],
      },
      {
        table: "pharma_lifecycle_stages",
        title: "Lifecycle stages",
        description: "The lifecycle is data-driven. Publish only approved stage labels.",
        fields: [
          { name: "key", label: "Key", required: true },
          { name: "label", label: "Label", required: true },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "position", label: "Position", kind: "number", required: true },
          { name: "lane", label: "Lane", kind: "select", options: ["institute", "bridge", "main", "post_market", "loop"].map((value) => ({ value, label: value })) },
          { name: "maps_to_stage", label: "Maps to asset stage" },
          { name: "loops_to_rd", label: "Loops back to R&D", kind: "checkbox" },
        ],
      },
    ];
  }

  if (slug === "innova-sci-smart-agriculture-food-safety") {
    return [
      {
        table: "safs_portfolio_categories",
        title: "Portfolio categories",
        description: "A category is a label, not evidence that a product exists.",
        fields: [
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "display_order", label: "Order", kind: "number" },
        ],
      },
      {
        table: "safs_products",
        title: "Products",
        description: "A product needs a confirmed stage and date before publication.",
        fields: [
          { name: "category_id", label: "Category", kind: "select", options: options((ctx as any).safsCategories ?? [], (row) => String(row.name)) },
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "confirmed_stage", label: "Confirmed stage" },
          { name: "stage_confirmed_at", label: "Stage confirmed on", kind: "date" },
          { name: "commercial_confirmed_at", label: "Commercial confirmation", kind: "date" },
        ],
      },
      {
        table: "safs_development_handoffs",
        title: "Development handoffs",
        description: "A handoff needs an approver before publication.",
        fields: [
          { name: "source_project_id", label: "Source project", kind: "select", options: projectOpts, required: true },
          { name: "handoff_route", label: "Route", kind: "select", options: ["internal", "co_development", "licensing", "technology_transfer"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
          { name: "receiving_entity", label: "Receiving entity" },
          { name: "summary", label: "Summary", kind: "textarea" },
        ],
      },
      {
        table: "safs_lifecycle_stages",
        title: "Lifecycle stages",
        description: "Stage labels and order are published only after approval.",
        fields: [
          { name: "key", label: "Key", required: true },
          { name: "label", label: "Label", required: true },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "position", label: "Position", kind: "number", required: true },
          { name: "lane", label: "Lane" },
          { name: "loops_to_rd", label: "Loops back to R&D", kind: "checkbox" },
        ],
      },
    ];
  }

  if (slug === "innova-sci-ai-scientific-technologies") {
    return [
      {
        table: "iaist_product_lines",
        title: "Product lines",
        description: "The three baseline lines are labels. Product claims need their own records.",
        fields: [
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "origin_label", label: "Technology Laboratory origin" },
          { name: "is_baseline", label: "Baseline line", kind: "checkbox" },
          { name: "display_order", label: "Order", kind: "number" },
        ],
      },
      {
        table: "iaist_products",
        title: "Products",
        description: "A product needs an accepted handoff, a confirmed stage and an approval before publication.",
        fields: [
          { name: "line_id", label: "Product line", kind: "select", options: lineOptions, required: true },
          { name: "origin_handoff_id", label: "Origin handoff", kind: "select", options: options((ctx as any).iaistHandoffs ?? [], (row) => String(row.title)) },
          { name: "slug", label: "Slug", required: true },
          { name: "name", label: "Name", required: true },
          { name: "summary", label: "Summary", kind: "textarea" },
          { name: "confirmed_stage", label: "Confirmed stage" },
          { name: "stage_confirmed_at", label: "Stage confirmed on", kind: "date" },
          { name: "availability", label: "Availability" },
        ],
      },
      {
        table: "iaist_technology_handoffs",
        title: "Technology handoffs",
        description: "A handoff is public only after the Technology Laboratory accepts it.",
        fields: [
          { name: "slug", label: "Slug", required: true },
          { name: "title", label: "Title", required: true },
          { name: "state", label: "State", kind: "select", options: ["proposed", "in_review", "accepted", "returned_to_rd"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
          { name: "source_project_id", label: "Source project", kind: "select", options: projectOpts },
          { name: "summary", label: "Summary", kind: "textarea" },
        ],
      },
      {
        table: "iaist_lifecycle_stages",
        title: "Lifecycle stages",
        description: "Per-line lifecycle stages are data-driven.",
        fields: [
          { name: "line_id", label: "Product line", kind: "select", options: lineOptions },
          { name: "key", label: "Key", required: true },
          { name: "label", label: "Label", required: true },
          { name: "position", label: "Position", kind: "number", required: true },
          { name: "loops_to_rd", label: "Loops back to R&D", kind: "checkbox" },
        ],
      },
    ];
  }

  return [
    {
      table: "departments",
      title: "Departments",
      description: "Department identity and approved overview text.",
      fields: [
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "acronym", label: "Acronym" },
        { name: "overview", label: "Overview", kind: "textarea" },
        { name: "research_vision", label: "Research vision", kind: "textarea" },
        { name: "research_strategy", label: "Research strategy", kind: "textarea" },
        { name: "scientific_domains", label: "Scientific domains (one per line)", kind: "list" },
        { name: "infrastructure", label: "Infrastructure", kind: "textarea" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "research_areas",
      title: "Research areas",
      description: "Areas belong to a published department.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions, required: true },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "description", label: "Description", kind: "textarea" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "laboratories",
      title: "Laboratories",
      description: "Laboratories are research units, never branch sub-units.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions, required: true },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "domain_group", label: "Domain group" },
        { name: "overview", label: "Overview", kind: "textarea" },
        { name: "capabilities", label: "Capabilities (one per line)", kind: "list" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "research_programs",
      title: "Programs",
      description: "Programs group projects and teams.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions, required: true },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "summary", label: "Summary", kind: "textarea" },
        { name: "objectives", label: "Objectives (one per line)", kind: "list" },
        { name: "featured", label: "Featured", kind: "checkbox" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "research_projects",
      title: "Projects",
      description: "Project state is a public research claim. Publish only approved state.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions, required: true },
        { name: "program_id", label: "Program", kind: "select", options: programOptions },
        { name: "laboratory_id", label: "Laboratory", kind: "select", options: laboratoryOptions },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "summary", label: "Summary", kind: "textarea" },
        { name: "state", label: "State", kind: "select", options: ["proposed", "active", "paused", "completed", "archived"].map((value) => ({ value, label: value })) },
        { name: "collaborative", label: "Collaborative", kind: "checkbox" },
        { name: "translational", label: "Translational", kind: "checkbox" },
        { name: "flagship", label: "Flagship", kind: "checkbox" },
        { name: "started_on", label: "Started", kind: "date" },
        { name: "completed_on", label: "Completed", kind: "date" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "researchers",
      title: "Researchers",
      description: "Personal data is public only after explicit consent.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions },
        { name: "laboratory_id", label: "Laboratory", kind: "select", options: laboratoryOptions },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "role_title", label: "Role title" },
        { name: "researcher_kind", label: "Kind", kind: "select", options: ["scientist", "engineer", "student", "collaborator", "leadership"].map((value) => ({ value, label: value })) },
        { name: "bio", label: "Biography", kind: "textarea" },
        { name: "orcid", label: "ORCID" },
        { name: "consent_public", label: "Public consent recorded", kind: "checkbox" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "publications",
      title: "Publications",
      description: "Bibliographic records with a DOI or HTTPS source.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions },
        { name: "laboratory_id", label: "Laboratory", kind: "select", options: laboratoryOptions },
        { name: "slug", label: "Slug", required: true },
        { name: "title", label: "Title", required: true },
        { name: "abstract", label: "Abstract", kind: "textarea" },
        { name: "publication_type", label: "Type", kind: "select", options: ["peer_reviewed", "preprint", "conference", "book_chapter", "report"].map((value) => ({ value, label: value.replace(/_/g, " ") })) },
        { name: "published_year", label: "Year", kind: "number", required: true },
        { name: "doi", label: "DOI" },
        { name: "url", label: "HTTPS URL" },
        { name: "published_at", label: "Published on", kind: "date" },
      ],
    },
    {
      table: "research_teams",
      title: "Teams",
      description: "Teams and their members. Member consent is enforced by the public view.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions, required: true },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "description", label: "Description", kind: "textarea" },
        { name: "focus", label: "Focus (one per line)", kind: "list" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "iird_posts",
      title: "News and events",
      description: "Research updates, events, conferences, hackathons and docathons.",
      fields: [
        { name: "slug", label: "Slug", required: true },
        { name: "title", label: "Title", required: true },
        { name: "post_type", label: "Type", kind: "select", options: ["news", "research_update", "event", "conference", "hackathon", "docathon"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
        { name: "summary", label: "Summary", kind: "textarea" },
        { name: "body", label: "Body", kind: "textarea", rows: 8 },
        { name: "published_at", label: "Published on", kind: "date" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "iird_positions",
      title: "Careers",
      description: "Positions, internships, student roles and collaborations.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions },
        { name: "slug", label: "Slug", required: true },
        { name: "title", label: "Title", required: true },
        { name: "position_type", label: "Type", kind: "select", options: ["research_position", "scientific_internship", "student", "collaborator"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
        { name: "summary", label: "Summary", kind: "textarea" },
        { name: "requirements", label: "Requirements", kind: "textarea" },
        { name: "location", label: "Location" },
        { name: "closes_at", label: "Closes", kind: "date" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "technology_transfers",
      title: "Technology transfers",
      description: "Three routes. A different approver must sign off before publication.",
      approve: true,
      fields: [
        { name: "slug", label: "Slug", required: true },
        { name: "title", label: "Title", required: true },
        { name: "route", label: "Route", kind: "select", options: ["institute_led", "licensing", "spinout"].map((value) => ({ value, label: value.replace(/_/g, " ") })), required: true },
        { name: "output_summary", label: "Output summary", kind: "textarea" },
        { name: "source_project_id", label: "Source project", kind: "select", options: projectOpts },
        { name: "receiving_entity", label: "Receiving entity" },
        { name: "state", label: "State", kind: "select", options: ["proposed", "in_review", "approved", "published", "archived"].map((value) => ({ value, label: value })) },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "shared_facilities",
      title: "Shared facilities",
      description: "Facilities are shared infrastructure, not branch sub-units.",
      fields: [
        { name: "department_id", label: "Department", kind: "select", options: departmentOptions },
        { name: "slug", label: "Slug", required: true },
        { name: "name", label: "Name", required: true },
        { name: "description", label: "Description", kind: "textarea" },
        { name: "location", label: "Location" },
        { name: "capabilities", label: "Capabilities (one per line)", kind: "list" },
        { name: "display_order", label: "Order", kind: "number" },
      ],
    },
    {
      table: "lifecycle_nodes",
      title: "Lifecycle nodes",
      description: "The research lifecycle diagram. Publish only approved nodes.",
      fields: [
        { name: "key", label: "Key", required: true },
        { name: "label", label: "Label", required: true },
        { name: "description", label: "Description", kind: "textarea" },
        { name: "position", label: "Position", kind: "number" },
        { name: "lane", label: "Lane" },
        { name: "loops_to_rd", label: "Loops back to R&D", kind: "checkbox" },
      ],
    },
    {
      table: "lifecycle_edges",
      title: "Lifecycle transitions",
      description: "Edges connect two published nodes.",
      fields: [
        { name: "from_node_id", label: "From", kind: "select", options: nodeOptions, required: true },
        { name: "to_node_id", label: "To", kind: "select", options: nodeOptions, required: true },
        { name: "label", label: "Label" },
      ],
    },
  ];
}

export default async function BranchRecordsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const branch = await supabase.from("branches").select("id,name,slug,internal_route").eq("id", id).maybeSingle();
  if (!branch.data) notFound();

  const db = supabase as any;
  const [
    departments, projects, laboratories, programs, researchers,
    assets, lines, teams, nodes, safsCategories, iaistHandoffs, pharmaHandoffs,
  ] = await Promise.all([
    db.from("departments").select("id,name").order("name"),
    db.from("research_projects").select("id,name").order("name"),
    db.from("laboratories").select("id,name").order("name"),
    db.from("research_programs").select("id,name").order("name"),
    db.from("researchers").select("id,name").order("name"),
    db.from("pharma_assets").select("id,name").order("name"),
    db.from("iaist_product_lines").select("id,name").order("name"),
    db.from("research_teams").select("id,name").order("name"),
    db.from("lifecycle_nodes").select("id,label").order("position"),
    db.from("safs_portfolio_categories").select("id,name").order("name"),
    db.from("iaist_technology_handoffs").select("id,title").order("title"),
    db.from("pharma_development_handoffs").select("id,package_summary").order("created_at", { ascending: false }),
  ]);

  const ctx = {
    departments: departments.data ?? [],
    projects: projects.data ?? [],
    laboratories: laboratories.data ?? [],
    programs: programs.data ?? [],
    researchers: researchers.data ?? [],
    assets: assets.data ?? [],
    lines: lines.data ?? [],
    teams: teams.data ?? [],
    nodes: nodes.data ?? [],
    safsCategories: safsCategories.data ?? [],
    iaistHandoffs: iaistHandoffs.data ?? [],
    pharmaHandoffs: pharmaHandoffs.data ?? [],
  };
  const sections = configFor(branch.data.slug, ctx);
  const isSuper = profile.role === "super_admin";
  const statusOptions = isSuper ? STATUS_OPTIONS : CONTENT_STATUSES;
  const returnPath = `/branches/${id}/records`;

  const rowsByTable = await Promise.all(
    sections.map((section) => db.from(section.table).select("*").limit(200)),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">Structured records</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{branch.data.name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-muted">{branch.data.internal_route}</p>
        </div>
        <div className="flex gap-3">
          <Link className={secondaryButtonClass} href={`/branches/${id}/content`}>Pages and navigation</Link>
          <Link className={secondaryButtonClass} href="/branches">Back to BPMS</Link>
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      <p className="rounded-lg border border-line bg-muted p-4 text-sm text-ink-muted">
        These modules write the typed records that feed the public branch pages. Content Admin can create and edit drafts or
        submit them for review; only a Super Admin can publish, approve or delete.
      </p>

      {sections.map((section, index) => (
        <RecordSection
          key={section.table}
          config={section}
          rows={(rowsByTable[index].data ?? []) as Row[]}
          returnPath={returnPath}
          statusOptions={statusOptions}
          canDelete={isSuper}
        />
      ))}
    </div>
  );
}

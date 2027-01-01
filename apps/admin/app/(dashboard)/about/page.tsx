/* eslint-disable @typescript-eslint/no-explicit-any */

import { toDateTimeLocalValue } from "@innovasci/db/datetime";
import { requireAdmin } from "@/lib/auth";
import { ContentEditor } from "./content-editor";
import {
  deleteAboutRecord,
  restoreAboutRevision,
  saveAboutRecord,
  saveAboutSection,
  saveAboutSeo,
  saveAboutSettings,
} from "../../about-actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "About" };

type Row = Record<string, any>;

const SECTION_TYPES = [
  "hero", "company_intro", "rich_text", "mission", "vision", "values_grid",
  "story_timeline", "what_we_build", "scientific_ecosystem", "organization_tree",
  "people_grid", "research_teaser", "technology_teaser", "global_presence",
  "partnerships_teaser", "impact_metrics", "milestones", "latest_news", "cta",
  "platform_grid", "technology_grid", "statistics", "map", "logo_wall",
  "partner_grid", "image_text", "video", "custom_embed",
];

const SECTION_SOURCES: Record<string, string> = {
  values_grid: "Edit in Values, below.",
  story_timeline: "Edit in Story and milestones, below (kind = story).",
  milestones: "Edit in Story and milestones, below (kind = milestone).",
  scientific_ecosystem: "Built from published Branches (BPMS /branches) and platform relationships (CPMS /relationships).",
  organization_tree: "Built from published Branches. Edit at /branches.",
  people_grid: "Edit in People and Leadership groups, below.",
  research_teaser: "Built from published research records. Edit in CPMS /research.",
  technology_teaser: "Built from published platforms. Edit in CPMS /platforms.",
  platform_grid: "Built from published platforms. Edit in CPMS /platforms.",
  technology_grid: "Built from published platforms. Edit in CPMS /platforms.",
  global_presence: "Edit in Global presence, below.",
  map: "Edit in Global presence, below.",
  impact_metrics: "Edit in Impact metrics, below.",
  latest_news: "Built from published Media & Insights content. Edit in CPMS /media-insights.",
};

const PEOPLE_GROUPS = [
  "leadership", "scientific_leadership", "engineering_leadership",
  "research_team", "operations", "advisory_board",
];

const PRESENCE_CATEGORIES = [
  "headquarters", "research_location", "laboratory",
  "educational_presence", "technology_operations", "strategic_region",
];

const IMPACT_CATEGORIES = ["scientific", "healthcare", "agricultural", "educational", "technology", "societal"];

type FieldConfig = {
  name: string;
  label: string;
  kind: "text" | "number" | "checkbox" | "date" | "textarea" | "list" | "json" | "select";
  options?: Array<{ value: string; label: string }>;
  rows?: number;
};

function mediaUrl(asset: Row): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const path = `${String(asset.bucket)}/${String(asset.path)}`;
  return base ? `${base}/storage/v1/object/public/${path}` : path;
}

function datetimeLocal(value: unknown): string {
  return toDateTimeLocalValue(typeof value === "string" ? value : null);
}

function statusOptions(role: string): string[] {
  return role === "super_admin" ? ["draft", "in_review", "approved", "published", "archived"] : ["draft", "in_review"];
}

function RecordForm({
  table,
  row,
  fields,
  canEdit,
  isSuper,
  statusTable = true,
}: {
  table: string;
  row?: Row;
  fields: FieldConfig[];
  canEdit: boolean;
  isSuper: boolean;
  statusTable?: boolean;
}) {
  const id = row?.id ? String(row.id) : "";
  return (
    <div className="rounded-lg border border-line bg-white p-5">
      <form action={saveAboutRecord} className="space-y-4">
        <input type="hidden" name="table" value={table} />
        <input type="hidden" name="id" value={id} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {fields.map((field) => {
            const value = row?.[field.name];
            if (field.kind === "checkbox") {
              return (
                <label key={field.name} className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name={`f_${field.name}`} defaultChecked={Boolean(value)} disabled={!canEdit} />
                  <span>{field.label}</span>
                  <input type="hidden" name={`kind_${field.name}`} value="checkbox" />
                </label>
              );
            }
            if (field.kind === "select") {
              return (
                <label key={field.name} className="block">
                  <span className={labelClass}>{field.label}</span>
                  <select className={inputClass} name={`f_${field.name}`} defaultValue={value ?? ""} disabled={!canEdit}>
                    {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  <input type="hidden" name={`kind_${field.name}`} value="select" />
                </label>
              );
            }
            if (field.kind === "textarea" || field.kind === "json") {
              return (
                <label key={field.name} className="block md:col-span-2 xl:col-span-3">
                  <span className={labelClass}>{field.label}</span>
                  <textarea
                    className={`${inputClass} font-mono`}
                    name={`f_${field.name}`}
                    rows={field.rows ?? (field.kind === "json" ? 6 : 4)}
                    defaultValue={
                      field.kind === "json"
                        ? JSON.stringify(value ?? (field.name === "links" ? [] : {}), null, 2)
                        : value ?? ""
                    }
                    disabled={!canEdit}
                  />
                  <input type="hidden" name={`kind_${field.name}`} value={field.kind === "json" ? "json" : "text"} />
                </label>
              );
            }
            const defaultValue = field.kind === "list" && Array.isArray(value) ? value.join("\n") : value ?? "";
            return (
              <label key={field.name} className="block">
                <span className={labelClass}>{field.label}</span>
                <input
                  className={inputClass}
                  name={`f_${field.name}`}
                  type={field.kind === "number" ? "number" : field.kind === "date" ? "date" : "text"}
                  step={field.kind === "number" ? "any" : undefined}
                  defaultValue={defaultValue}
                  disabled={!canEdit}
                />
                <input type="hidden" name={`kind_${field.name}`} value={field.kind === "list" ? "list" : field.kind === "number" ? "number" : "text"} />
                {field.kind === "list" ? <span className="mt-1 block text-xs text-ink-muted">Comma or newline separated</span> : null}
              </label>
            );
          })}
        </div>
        {statusTable ? (
          <label className="block max-w-xs">
            <span className={labelClass}>Status</span>
            <select className={inputClass} name="status" defaultValue={row?.status ?? "draft"} disabled={!canEdit}>
              {statusOptions(isSuper ? "super_admin" : "content_admin").map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        ) : null}
        {canEdit ? <button className={buttonClass} type="submit">{id ? "Save" : "Create"}</button> : null}
      </form>
      {id && isSuper ? (
        <form action={deleteAboutRecord} className="mt-3">
          <input type="hidden" name="table" value={table} />
          <input type="hidden" name="id" value={id} />
          <button className={secondaryButtonClass} type="submit">Delete</button>
        </form>
      ) : null}
    </div>
  );
}

export default async function AboutAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string; warn?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const client = supabase as unknown as { from: (table: string) => any };
  const canEdit = profile.role !== "system_admin";
  const isSuper = profile.role === "super_admin";

  const [pageResult, sectionsResult, valuesResult, milestonesResult, peopleResult, leadershipResult, presenceResult, metricsResult, menuResult, revisionsResult, settingsResult, mediaResult] = await Promise.all([
    client.from("pages").select("*").eq("slug", "about").maybeSingle(),
    client.from("about_sections").select("*").order("display_order", { ascending: true }),
    client.from("about_values").select("*").order("display_order", { ascending: true }),
    client.from("about_milestones").select("*").order("kind").order("display_order", { ascending: true }),
    client.from("about_people").select("*").order("full_name", { ascending: true }),
    client.from("about_leadership").select("*").order("display_order", { ascending: true }),
    client.from("about_presence").select("*").order("display_order", { ascending: true }),
    client.from("about_impact_metrics").select("*").order("display_order", { ascending: true }),
    client.from("about_menu_items").select("*").order("group_order").order("display_order"),
    client.from("content_revisions").select("id,content_type,content_id,change_kind,created_at,snapshot").eq("content_type", "about_sections").order("created_at", { ascending: false }).limit(12),
    client.from("about_settings").select("*").order("key"),
    client.from("media_assets").select("id,file_name,bucket,path,alt_text,status,is_public").eq("is_public", true).order("created_at", { ascending: false }).limit(12),
  ]);

  const page = pageResult.data as Row | null;
  const sections = (sectionsResult.data ?? []) as Row[];
  const values = (valuesResult.data ?? []) as Row[];
  const milestones = (milestonesResult.data ?? []) as Row[];
  const people = (peopleResult.data ?? []) as Row[];
  const leadership = (leadershipResult.data ?? []) as Row[];
  const presence = (presenceResult.data ?? []) as Row[];
  const metrics = (metricsResult.data ?? []) as Row[];
  const menu = (menuResult.data ?? []) as Row[];
  const revisions = (revisionsResult.data ?? []) as Row[];
  const settings = (settingsResult.data ?? []) as Row[];
  const media = (mediaResult.data ?? []) as Row[];
  const embedHosts = settings.find((row) => row.key === "embed_hosts")?.value ?? [];

  const seoResult = page
    ? await client.from("seo_meta").select("*").eq("content_type", "about").eq("content_id", page.id).maybeSingle()
    : { data: null };
  const seo = seoResult.data as Row | null;

  const peopleOptions = people.map((person) => ({ value: String(person.id), label: String(person.full_name) }));
  const statusFor = isSuper ? "super_admin" : "content_admin";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink">About Management System</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Company identity, sections, people, presence, impact and navigation. Publishing and SEO are Super Admin only.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} warn={params.warn} />

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Media library URLs</summary>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Paste a URL into an image <code>src</code> field. Only public assets are listed. Upload new files in Media.
        </p>
        <ul className="mt-3 space-y-2 text-xs">
          {media.map((asset) => (
            <li key={String(asset.id)}>
              <p className="font-medium text-ink">{String(asset.file_name ?? asset.path)}</p>
              <code className="block break-all text-ink-muted">{mediaUrl(asset)}</code>
            </li>
          ))}
          {media.length === 0 ? <li className="text-ink-muted">No public media assets yet.</li> : null}
        </ul>
      </details>

      {!canEdit ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin has read-only access to About content, settings and SEO.
        </p>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Locked sections</h2>
            <p className="mt-1 text-sm text-ink-muted">
              The 18 landing positions are locked. Extra sections are allowed after position 18 or on sub-pages.
            </p>
          </div>
          {canEdit && page ? (
            <form action={saveAboutSection} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4">
              <input type="hidden" name="page_id" value={String(page.id)} />
              <label>
                <span className={labelClass}>Section type</span>
                <select className={inputClass} name="section_type" defaultValue="rich_text">
                  {SECTION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                <span className={labelClass}>Order</span>
                <input className={inputClass} name="display_order" type="number" defaultValue={sections.length + 1} />
              </label>
              <label>
                <span className={labelClass}>Title</span>
                <input className={inputClass} name="title" />
              </label>
              <input type="hidden" name="content" value="{}" />
              <input type="hidden" name="status" value="draft" />
              <input type="hidden" name="audience" value="public" />
              <button className={buttonClass} type="submit">Add section</button>
            </form>
          ) : null}
        </div>

        {sections.length === 0 ? <p className="text-sm text-ink-muted">No About section rows found. Re-run the About seed.</p> : null}
        {sections.map((section, index) => (
          <details key={String(section.id)} className="rounded-lg border border-line bg-white p-5" open={index === 0}>
            <summary className="cursor-pointer font-semibold text-ink">
              {section.display_order}. {section.section_type}
              <span className="ml-2 text-xs font-normal text-ink-muted">{section.title ?? "Untitled"}</span>
              <span className="ml-2"><StatusBadge status={String(section.status)} /></span>
              <span className="ml-2 text-xs font-normal text-ink-muted">v{section.version}</span>
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {section.status === "published"
                ? "Public: visible while the row is visible, public and inside its publish window."
                : "Public: hidden until a Super Admin publishes this row."}
              {Object.keys((section.content ?? {}) as Record<string, unknown>).length === 0 ? " Content is empty." : ""}
              {SECTION_SOURCES[String(section.section_type)]
                ? ` ${SECTION_SOURCES[String(section.section_type)]}`
                : ""}
            </p>
            <form action={saveAboutSection} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={String(section.id)} />
              <input type="hidden" name="page_id" value={String(section.page_id)} />
              <input type="hidden" name="section_type" value={String(section.section_type)} />
              <div className="grid gap-4 md:grid-cols-2">
                <label>
                  <span className={labelClass}>Title</span>
                  <input className={inputClass} name="title" defaultValue={section.title ?? ""} disabled={!canEdit} />
                </label>
                <label>
                  <span className={labelClass}>Subtitle</span>
                  <input className={inputClass} name="subtitle" defaultValue={section.subtitle ?? ""} disabled={!canEdit} />
                </label>
                <label>
                  <span className={labelClass}>Display order</span>
                  <input className={inputClass} name="display_order" type="number" defaultValue={section.display_order} disabled={!canEdit} />
                </label>
                <label>
                  <span className={labelClass}>Audience</span>
                  <select className={inputClass} name="audience" defaultValue={section.audience} disabled={!canEdit}>
                    <option value="public">public</option>
                    <option value="authenticated_preview">authenticated preview</option>
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Publish at</span>
                  <input className={inputClass} name="publish_at" type="datetime-local" defaultValue={datetimeLocal(section.publish_at)} disabled={!canEdit} />
                </label>
                <label>
                  <span className={labelClass}>Unpublish at</span>
                  <input className={inputClass} name="unpublish_at" type="datetime-local" defaultValue={datetimeLocal(section.unpublish_at)} disabled={!canEdit} />
                </label>
                <label>
                  <span className={labelClass}>Status</span>
                  <select className={inputClass} name="status" defaultValue={section.status} disabled={!canEdit}>
                    {statusOptions(statusFor).map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="is_visible" defaultChecked={Boolean(section.is_visible)} disabled={!canEdit} /> Visible
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="is_featured" defaultChecked={Boolean(section.is_featured)} disabled={!canEdit} /> Featured
                </label>
              </div>
              <ContentEditor
                sectionType={String(section.section_type)}
                defaultValue={JSON.stringify(section.content ?? {}, null, 2)}
                disabled={!canEdit}
              />
              {canEdit ? <button className={buttonClass} type="submit">Save section</button> : null}
            </form>
          </details>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Values</h2>
        {values.map((row) => (
          <RecordForm key={String(row.id)} table="about_values" row={row} canEdit={canEdit} isSuper={isSuper} fields={[
            { name: "title", label: "Title", kind: "text" },
            { name: "description", label: "Description", kind: "textarea" },
            { name: "icon", label: "Icon", kind: "text" },
            { name: "display_order", label: "Display order", kind: "number" },
            { name: "is_visible", label: "Visible", kind: "checkbox" },
          ]} />
        ))}
        {canEdit ? <RecordForm table="about_values" canEdit={canEdit} isSuper={isSuper} fields={[
          { name: "title", label: "Title", kind: "text" },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "display_order", label: "Display order", kind: "number" },
          { name: "is_visible", label: "Visible", kind: "checkbox" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Story and milestones</h2>
        {milestones.map((row) => (
          <RecordForm key={String(row.id)} table="about_milestones" row={row} canEdit={canEdit} isSuper={isSuper} fields={[
            { name: "kind", label: "Kind", kind: "select", options: [{ value: "story", label: "story" }, { value: "milestone", label: "milestone" }] },
            { name: "stage_label", label: "Stage label", kind: "text" },
            { name: "event_date", label: "Event date", kind: "date" },
            { name: "date_precision", label: "Date precision", kind: "select", options: [{ value: "", label: "—" }, { value: "year", label: "year" }, { value: "month", label: "month" }, { value: "day", label: "day" }] },
            { name: "title", label: "Title", kind: "text" },
            { name: "description", label: "Description", kind: "textarea" },
            { name: "display_order", label: "Display order", kind: "number" },
            { name: "is_visible", label: "Visible", kind: "checkbox" },
          ]} />
        ))}
        {canEdit ? <RecordForm table="about_milestones" canEdit={canEdit} isSuper={isSuper} fields={[
          { name: "kind", label: "Kind", kind: "select", options: [{ value: "milestone", label: "milestone" }, { value: "story", label: "story" }] },
          { name: "stage_label", label: "Stage label", kind: "text" },
          { name: "event_date", label: "Event date", kind: "date" },
          { name: "date_precision", label: "Date precision", kind: "select", options: [{ value: "", label: "—" }, { value: "year", label: "year" }, { value: "month", label: "month" }, { value: "day", label: "day" }] },
          { name: "title", label: "Title", kind: "text" },
          { name: "description", label: "Description", kind: "textarea" },
          { name: "display_order", label: "Display order", kind: "number" },
          { name: "is_visible", label: "Visible", kind: "checkbox" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">People</h2>
        {people.map((row) => (
          <RecordForm key={String(row.id)} table="about_people" row={row} canEdit={canEdit} isSuper={isSuper} fields={[
            { name: "slug", label: "Slug", kind: "text" },
            { name: "full_name", label: "Full name", kind: "text" },
            { name: "position_title", label: "Position title", kind: "text" },
            { name: "short_bio", label: "Short bio", kind: "textarea" },
            { name: "expertise", label: "Expertise", kind: "list" },
            { name: "research_interests", label: "Research interests", kind: "list" },
            { name: "links", label: "Links JSON (HTTPS only)", kind: "json" },
            { name: "consent_confirmed", label: "Consent confirmed", kind: "checkbox" },
          ]} />
        ))}
        {canEdit ? <RecordForm table="about_people" canEdit={canEdit} isSuper={isSuper} fields={[
          { name: "slug", label: "Slug", kind: "text" },
          { name: "full_name", label: "Full name", kind: "text" },
          { name: "position_title", label: "Position title", kind: "text" },
          { name: "short_bio", label: "Short bio", kind: "textarea" },
          { name: "expertise", label: "Expertise", kind: "list" },
          { name: "research_interests", label: "Research interests", kind: "list" },
          { name: "links", label: "Links JSON (HTTPS only)", kind: "json" },
          { name: "consent_confirmed", label: "Consent confirmed", kind: "checkbox" },
        ]} /> : null}

        <h3 className="pt-2 font-semibold text-ink">Leadership groups</h3>
        {leadership.map((row) => (
          <RecordForm key={String(row.id)} table="about_leadership" row={row} canEdit={canEdit} isSuper={isSuper} statusTable={false} fields={[
            { name: "person_id", label: "Person", kind: "select", options: peopleOptions },
            { name: "group_key", label: "Group", kind: "select", options: PEOPLE_GROUPS.map((group) => ({ value: group, label: group })) },
            { name: "display_order", label: "Display order", kind: "number" },
            { name: "is_visible", label: "Visible", kind: "checkbox" },
          ]} />
        ))}
        {canEdit && peopleOptions.length > 0 ? <RecordForm table="about_leadership" canEdit={canEdit} isSuper={isSuper} statusTable={false} fields={[
          { name: "person_id", label: "Person", kind: "select", options: peopleOptions },
          { name: "group_key", label: "Group", kind: "select", options: PEOPLE_GROUPS.map((group) => ({ value: group, label: group })) },
          { name: "display_order", label: "Display order", kind: "number" },
          { name: "is_visible", label: "Visible", kind: "checkbox" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Global presence</h2>
        {presence.map((row) => (
          <RecordForm key={String(row.id)} table="about_presence" row={row} canEdit={canEdit} isSuper={isSuper} fields={[
            { name: "category", label: "Category", kind: "select", options: PRESENCE_CATEGORIES.map((value) => ({ value, label: value })) },
            { name: "name", label: "Name", kind: "text" },
            { name: "city", label: "City", kind: "text" },
            { name: "country", label: "Country", kind: "text" },
            { name: "lat", label: "Latitude", kind: "number" },
            { name: "lng", label: "Longitude", kind: "number" },
            { name: "officially_confirmed", label: "Officially confirmed", kind: "checkbox" },
            { name: "display_order", label: "Display order", kind: "number" },
          ]} />
        ))}
        {canEdit ? <RecordForm table="about_presence" canEdit={canEdit} isSuper={isSuper} fields={[
          { name: "category", label: "Category", kind: "select", options: PRESENCE_CATEGORIES.map((value) => ({ value, label: value })) },
          { name: "name", label: "Name", kind: "text" },
          { name: "city", label: "City", kind: "text" },
          { name: "country", label: "Country", kind: "text" },
          { name: "lat", label: "Latitude", kind: "number" },
          { name: "lng", label: "Longitude", kind: "number" },
          { name: "officially_confirmed", label: "Officially confirmed", kind: "checkbox" },
          { name: "display_order", label: "Display order", kind: "number" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Impact metrics</h2>
        {metrics.map((row) => (
          <RecordForm key={String(row.id)} table="about_impact_metrics" row={row} canEdit={canEdit} isSuper={isSuper} fields={[
            { name: "category", label: "Category", kind: "select", options: IMPACT_CATEGORIES.map((value) => ({ value, label: value })) },
            { name: "label", label: "Label", kind: "text" },
            { name: "value_numeric", label: "Numeric value", kind: "number" },
            { name: "value_text", label: "Text value", kind: "text" },
            { name: "unit", label: "Unit", kind: "text" },
            { name: "as_of", label: "As of", kind: "date" },
            { name: "source_note", label: "Source note", kind: "textarea" },
            { name: "display_order", label: "Display order", kind: "number" },
          ]} />
        ))}
        {canEdit ? <RecordForm table="about_impact_metrics" canEdit={canEdit} isSuper={isSuper} fields={[
          { name: "category", label: "Category", kind: "select", options: IMPACT_CATEGORIES.map((value) => ({ value, label: value })) },
          { name: "label", label: "Label", kind: "text" },
          { name: "value_numeric", label: "Numeric value", kind: "number" },
          { name: "value_text", label: "Text value", kind: "text" },
          { name: "unit", label: "Unit", kind: "text" },
          { name: "as_of", label: "As of", kind: "date" },
          { name: "source_note", label: "Source note", kind: "textarea" },
          { name: "display_order", label: "Display order", kind: "number" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Navigation</h2>
        <p className="text-sm text-ink-muted">The mega-menu is grouped into four groups and read from this table.</p>
        {menu.map((row) => (
          <RecordForm key={String(row.id)} table="about_menu_items" row={row} canEdit={isSuper} isSuper={isSuper} statusTable={false} fields={[
            { name: "group_label", label: "Group label", kind: "text" },
            { name: "group_order", label: "Group order", kind: "number" },
            { name: "label", label: "Label", kind: "text" },
            { name: "route", label: "Route", kind: "text" },
            { name: "display_order", label: "Display order", kind: "number" },
            { name: "is_visible", label: "Visible", kind: "checkbox" },
          ]} />
        ))}
        {isSuper ? <RecordForm table="about_menu_items" canEdit isSuper statusTable={false} fields={[
          { name: "group_label", label: "Group label", kind: "text" },
          { name: "group_order", label: "Group order", kind: "number" },
          { name: "label", label: "Label", kind: "text" },
          { name: "route", label: "Route", kind: "text" },
          { name: "display_order", label: "Display order", kind: "number" },
          { name: "is_visible", label: "Visible", kind: "checkbox" },
        ]} /> : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">SEO</h2>
        {isSuper ? (
          <form action={saveAboutSeo} className="space-y-4 rounded-lg border border-line bg-white p-5">
            <input type="hidden" name="page_id" value={page ? String(page.id) : ""} />
            <div className="grid gap-4 md:grid-cols-2">
              <label><span className={labelClass}>Title</span><input className={inputClass} name="title" defaultValue={seo?.title ?? ""} /></label>
              <label><span className={labelClass}>Canonical path</span><input className={inputClass} name="canonical_path" defaultValue={seo?.canonical_path ?? "/about"} /></label>
              <label className="md:col-span-2"><span className={labelClass}>Description</span><textarea className={inputClass} name="description" rows={3} defaultValue={seo?.description ?? ""} /></label>
              <label className="md:col-span-2"><span className={labelClass}>JSON-LD override</span><textarea className={`${inputClass} font-mono`} name="json_ld" rows={6} defaultValue={seo?.json_ld ? JSON.stringify(seo.json_ld, null, 2) : ""} /></label>
              <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" name="noindex" defaultChecked={Boolean(seo?.noindex)} /> noindex</label>
            </div>
            <button className={buttonClass} type="submit">Save SEO</button>
          </form>
        ) : (
          <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">SEO is Super Admin only.</p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Embed allow-list</h2>
        <form action={saveAboutSettings} className="space-y-3 rounded-lg border border-line bg-white p-5">
          <label className="block">
            <span className={labelClass}>Allowed embed hosts (JSON array)</span>
            <textarea className={`${inputClass} font-mono`} name="embed_hosts" rows={4} defaultValue={JSON.stringify(embedHosts, null, 2)} disabled={!isSuper} />
          </label>
          {isSuper ? <button className={buttonClass} type="submit">Save settings</button> : null}
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Section revisions</h2>
        {revisions.length === 0 ? <p className="text-sm text-ink-muted">No revisions yet.</p> : null}
        <ul className="space-y-2">
          {revisions.map((revision) => (
            <li key={String(revision.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4 text-sm">
              <span>{new Date(String(revision.created_at)).toLocaleString()} · {String(revision.change_kind)}</span>
              {isSuper ? (
                <form action={restoreAboutRevision}>
                  <input type="hidden" name="revision_id" value={String(revision.id)} />
                  <button className={secondaryButtonClass} type="submit">Restore as new draft</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

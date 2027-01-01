import { Link } from "@/app/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  COMMON_DOMAIN_METADATA_FIELDS,
  DOMAIN_METADATA_FIELDS,
  PARTNERSHIP_STATUSES,
  PROGRAM_CONTENT_STATUSES,
  PROGRAM_STATUSES,
} from "@/lib/constants";
import {
  addProgramLink,
  addProgramMilestone,
  publishProgram,
  requestProgramSignoff,
  setPartnershipStatus,
  updateProgram,
  upsertProgramSeo,
} from "../../../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../../../ui";

const DETAIL_SECTION_OPTIONS = [
  ["overview", "Program overview"],
  ["scientific_area", "Scientific area"],
  ["indication_application", "Indication / application"],
  ["scientific_rationale", "Scientific rationale"],
  ["current_development_stage", "Current development stage"],
  ["development_timeline", "Development timeline"],
  ["key_milestones", "Key milestones"],
  ["computational_work", "Computational work"],
  ["experimental_validation", "Experimental validation"],
  ["data_evidence", "Data / evidence"],
  ["platform_technologies", "Platform technologies used"],
  ["related_models", "Related models"],
  ["publications", "Publications"],
  ["ip_licensing", "IP / licensing status"],
  ["partnerships", "Partnerships"],
  ["contact", "Contact / partnership"],
] as const;

export const metadata = { title: "Program" };

export default async function ProgramAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireAdmin();
  const { data: program, error } = await supabase.from("programs").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!program) notFound();

  const [pipelineResult, platformResult, milestones, links, approvals, seo] = await Promise.all([
    supabase.from("pipelines").select("*").eq("id", program.pipeline_id).maybeSingle(),
    supabase.from("platforms").select("*").eq("id", program.platform_id).maybeSingle(),
    supabase.from("program_milestones").select("*").eq("program_id", id).order("stage_key"),
    supabase.from("program_links").select("*").eq("program_id", id).order("created_at"),
    supabase
      .from("publish_approvals")
      .select("*")
      .eq("content_type", "programs")
      .eq("content_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "programs")
      .eq("content_id", id)
      .maybeSingle(),
  ]);

  const pipeline = pipelineResult.data;
  const platform = platformResult.data;
  const { data: stages } = pipeline?.stage_template_id
    ? await supabase
        .from("pipeline_stage_template_stages")
        .select("*")
        .eq("template_id", pipeline.stage_template_id)
        .order("position")
    : { data: [] };

  const canEdit = profile.role !== "system_admin";
  const canGovern = profile.role === "super_admin";
  const configuredSections = Array.isArray(program.detail_sections)
    ? (program.detail_sections as Array<{ type?: unknown; enabled?: unknown }>)
    : [];
  const enabledSections = new Set(
    configuredSections.length > 0
      ? configuredSections
          .filter((section) => section.enabled !== false && typeof section.type === "string")
          .map((section) => section.type as string)
      : DETAIL_SECTION_OPTIONS.map(([type]) => type),
  );
  const metadata = (program.domain_metadata ?? {}) as Record<string, unknown>;
  const metadataFields = [
    ...(DOMAIN_METADATA_FIELDS[pipeline?.pipeline_type ?? ""] ?? []),
    ...COMMON_DOMAIN_METADATA_FIELDS,
  ];
  const metadataValue = (key: string) => {
    const value = metadata[key];
    if (value === null || value === undefined) return "";
    return typeof value === "object" ? JSON.stringify(value) : String(value);
  };
  const latestApproval = approvals.data?.[0] ?? null;
  const approved = latestApproval?.status === "approved";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {pipeline?.name ?? "Pipeline"} · Program
          </p>
          <h1 className="text-2xl font-semibold text-ink">{program.name}</h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">{program.slug}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={program.status_content} />
          <StatusBadge status={program.status} />
          {pipeline ? (
            <Link href={`/pipelines/${pipeline.id}`} className={secondaryButtonClass}>Back to pipeline</Link>
          ) : null}
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Program content</h2>
        <form action={updateProgram} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <input type="hidden" name="id" value={program.id} />
          <label>
            <span className={labelClass}>Name</span>
            <input className={inputClass} name="name" defaultValue={program.name} disabled={!canEdit} required />
          </label>
          <label>
            <span className={labelClass}>Slug</span>
            <input className={inputClass} name="slug" defaultValue={program.slug} disabled={!canEdit} required />
          </label>
          <label>
            <span className={labelClass}>Program type</span>
            <input className={inputClass} name="program_type" defaultValue={program.program_type ?? ""} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>Scientific areas (comma separated)</span>
            <input className={inputClass} name="scientific_domain" defaultValue={program.scientific_domain.join(", ")} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>Current stage</span>
            <select className={inputClass} name="current_stage_key" defaultValue={program.current_stage_key ?? ""} disabled={!canEdit}>
              <option value="">Not confirmed</option>
              {(stages ?? []).map((stage) => (
                <option key={stage.id} value={stage.key}>{stage.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Program status</span>
            <select className={inputClass} name="status" defaultValue={program.status} disabled={!canEdit}>
              {PROGRAM_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Priority</span>
            <input className={inputClass} name="priority" type="number" defaultValue={program.priority} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>End product</span>
            <input className={inputClass} name="product_type" defaultValue={program.product_type ?? ""} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>Content status</span>
            <select className={inputClass} name="status_content" defaultValue={program.status_content} disabled={!canEdit}>
              {PROGRAM_CONTENT_STATUSES.map((status) => (
                <option key={status} value={status} disabled={!canGovern && !["draft", "in_review"].includes(status)}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-2 xl:col-span-3">
            <span className={labelClass}>Description</span>
            <textarea className={inputClass} name="description" rows={4} defaultValue={program.description ?? ""} disabled={!canEdit} />
          </label>
          <label className="md:col-span-2 xl:col-span-3">
            <span className={labelClass}>Domain metadata (JSON object, typed per pipeline)</span>
            <textarea
              className={`${inputClass} font-mono text-xs`}
              name="domain_metadata"
              rows={6}
              defaultValue={JSON.stringify(program.domain_metadata ?? {}, null, 2)}
              disabled={!canEdit}
            />
          </label>
          <fieldset className="md:col-span-2 xl:col-span-3 rounded-md border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">
              Typed domain fields ({pipeline?.pipeline_type ?? "generic"})
            </legend>
            <p className="mb-3 text-xs text-ink-muted">
              These fields override matching JSON keys above. The JSON editor remains available for pipeline-specific extras.
            </p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {metadataFields.map(([key, label]) => (
                <label key={key}>
                  <span className={labelClass}>{label}</span>
                  <input
                    className={inputClass}
                    name={`meta_${key}`}
                    defaultValue={metadataValue(key)}
                    disabled={!canEdit}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="md:col-span-2 xl:col-span-3 rounded-md border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Program detail sections</legend>
            <p className="mb-3 text-xs text-ink-muted">
              Hero is always shown. Selected sections render in this order; sections without data are omitted.
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {DETAIL_SECTION_OPTIONS.map(([type, label]) => (
                <label key={type} className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="detail_sections"
                    value={type}
                    defaultChecked={enabledSections.has(type)}
                    disabled={!canEdit}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {canGovern ? (
            <>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="featured" defaultChecked={program.featured} /> Featured
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="is_visible" defaultChecked={program.is_visible} /> Visible
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="show_in_public_lists" defaultChecked={program.show_in_public_lists} /> Show in public lists
              </label>
              <label>
                <span className={labelClass}>Partnership status</span>
                <select className={inputClass} name="partnership_status" defaultValue={program.partnership_status ?? ""}>
                  <option value="">Not confirmed</option>
                  {PARTNERSHIP_STATUSES.map((status) => (
                    <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Licensing status</span>
                <input className={inputClass} name="licensing_status" defaultValue={program.licensing_status ?? ""} />
              </label>
            </>
          ) : null}
          {canEdit ? (
            <div className="md:col-span-2 xl:col-span-3">
              <button className={buttonClass} type="submit">Save program</button>
            </div>
          ) : null}
        </form>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Publishing governance</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Public visibility requires a published platform, a published pipeline and an approved System Admin sign-off.
        </p>
        <dl className="mt-3 grid gap-2 text-sm md:grid-cols-3">
          <div>
            <dt className="text-ink-muted">Latest sign-off</dt>
            <dd className="font-medium text-ink">{latestApproval ? `${latestApproval.status} (${latestApproval.required_signoff_role})` : "None"}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Partnership confirmed</dt>
            <dd className="font-medium text-ink">{program.partnership_confirmed_at ? new Date(program.partnership_confirmed_at).toLocaleString() : "No"}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Platform</dt>
            <dd className="font-medium text-ink">{platform?.name ?? "Unknown"}</dd>
          </div>
        </dl>

        {canGovern ? (
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            <form action={requestProgramSignoff}>
              <input type="hidden" name="id" value={program.id} />
              <button className={secondaryButtonClass} type="submit">Request System Admin sign-off</button>
            </form>
            <form action={publishProgram}>
              <input type="hidden" name="id" value={program.id} />
              <button className={buttonClass} type="submit" disabled={!approved}>Publish program</button>
            </form>
            <form action={setPartnershipStatus} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={program.id} />
              <label>
                <span className={labelClass}>Partnership status</span>
                <select className={inputClass} name="partnership_status" defaultValue={program.partnership_status ?? ""}>
                  <option value="">Not confirmed</option>
                  {PARTNERSHIP_STATUSES.map((status) => (
                    <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Licensing status</span>
                <input className={inputClass} name="licensing_status" defaultValue={program.licensing_status ?? ""} />
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="confirm_partnership" required /> I confirm this partnership/licensing statement
              </label>
              <button className={secondaryButtonClass} type="submit">Save partnership</button>
            </form>
          </div>
        ) : (
          <p className="mt-4 border-t border-line pt-4 text-sm text-ink-muted">
            Only a Super Admin may request sign-off, publish, or change partnership status.
          </p>
        )}
        {!approved && canGovern ? (
          <p className="mt-3 text-xs text-amber-700">
            Publishing stays disabled until the System Admin approves the latest request.
          </p>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Milestones</h2>
          {(milestones.data ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No milestones yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {(milestones.data ?? []).map((milestone) => (
                <li key={milestone.id} className="py-2 text-sm">
                  <p className="font-medium text-ink">{milestone.title ?? milestone.stage_key}</p>
                  <p className="text-xs text-ink-muted">
                    {milestone.stage_key} · {milestone.state} · {milestone.status}
                    {milestone.event_date ? ` · ${milestone.event_date}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {canGovern ? (
            <form action={addProgramMilestone} className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-2">
              <input type="hidden" name="program_id" value={program.id} />
              <label>
                <span className={labelClass}>Stage</span>
                <select className={inputClass} name="stage_key" required defaultValue="">
                  <option value="" disabled>Select a stage</option>
                  {(stages ?? []).map((stage) => (
                    <option key={stage.id} value={stage.key}>{stage.label}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>State</span>
                <select className={inputClass} name="state" defaultValue="upcoming">
                  {["completed", "active", "upcoming"].map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Date</span>
                <input className={inputClass} name="event_date" type="date" />
              </label>
              <label>
                <span className={labelClass}>Title</span>
                <input className={inputClass} name="title" />
              </label>
              <label className="md:col-span-2">
                <span className={labelClass}>Description</span>
                <textarea className={inputClass} name="description" rows={2} />
              </label>
              <label>
                <span className={labelClass}>Status</span>
                <select className={inputClass} name="status" defaultValue="draft">
                  {["draft", "in_review", "approved", "published", "archived"].map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button className={buttonClass} type="submit">Add milestone</button>
              </div>
            </form>
          ) : null}
        </section>

        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Links</h2>
          {(links.data ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No links yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {(links.data ?? []).map((link) => (
                <li key={link.id} className="py-2 text-sm">
                  <p className="font-medium text-ink">{link.label ?? link.link_type}</p>
                  <p className="text-xs text-ink-muted">{link.url ?? "No URL"}</p>
                </li>
              ))}
            </ul>
          )}
          {canGovern ? (
            <form action={addProgramLink} className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-2">
              <input type="hidden" name="program_id" value={program.id} />
              <label>
                <span className={labelClass}>Type</span>
                <select className={inputClass} name="link_type" defaultValue="publication">
                  {["publication", "platform_technology", "related_model", "partner", "media"].map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Label</span>
                <input className={inputClass} name="label" />
              </label>
              <label className="md:col-span-2">
                <span className={labelClass}>HTTPS URL</span>
                <input className={inputClass} name="url" type="url" pattern="https://.*" />
              </label>
              <div className="md:col-span-2">
                <button className={buttonClass} type="submit">Add link</button>
              </div>
            </form>
          ) : null}
        </section>
      </div>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">SEO</h2>
        <form action={upsertProgramSeo} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="program_id" value={program.id} />
          <label>
            <span className={labelClass}>Title</span>
            <input className={inputClass} name="title" defaultValue={seo.data?.title ?? ""} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>Canonical path</span>
            <input className={inputClass} name="canonical_path" defaultValue={seo.data?.canonical_path ?? ""} disabled={!canEdit} />
          </label>
          <label className="md:col-span-2">
            <span className={labelClass}>Description</span>
            <textarea className={inputClass} name="description" rows={2} defaultValue={seo.data?.description ?? ""} disabled={!canEdit} />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="noindex" defaultChecked={seo.data?.noindex ?? false} disabled={!canEdit} /> Noindex
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name="structured_data_reviewed"
              defaultChecked={seo.data?.structured_data_reviewed ?? false}
              disabled={!canEdit}
            />{" "}
            Legal/regulatory review complete (allow ResearchProject JSON-LD)
          </label>
          {canEdit ? (
            <div className="md:col-span-2">
              <button className={buttonClass} type="submit">Save SEO</button>
            </div>
          ) : null}
        </form>
      </section>
    </div>
  );
}

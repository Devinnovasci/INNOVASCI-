import { Link } from "@/app/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { PROGRAM_STATUSES } from "@/lib/constants";
import {
  addPipelineStage,
  createProgram,
  deletePipelineStage,
  updatePipeline,
} from "../../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../../ui";

export const metadata = { title: "Pipeline" };

export default async function PipelineAdminDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireAdmin();
  const { data: pipeline, error } = await supabase.from("pipelines").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!pipeline) notFound();

  const [platforms, templates, programs] = await Promise.all([
    supabase.from("platforms").select("id,name,slug").order("name"),
    supabase.from("pipeline_stage_templates").select("*").order("name"),
    supabase.from("programs").select("*").eq("pipeline_id", id).order("priority", { ascending: false }).order("name"),
  ]);

  const { data: stages } = pipeline.stage_template_id
    ? await supabase
        .from("pipeline_stage_template_stages")
        .select("*")
        .eq("template_id", pipeline.stage_template_id)
        .order("position")
    : { data: [] };

  const template = (templates.data ?? []).find((row) => row.id === pipeline.stage_template_id);
  const canManage = profile.role === "super_admin";
  const canEditPrograms = profile.role !== "system_admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Pipeline</p>
          <h1 className="text-2xl font-semibold text-ink">{pipeline.name}</h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">{pipeline.slug}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={pipeline.status} />
          <Link href="/pipelines" className={secondaryButtonClass}>Back to pipelines</Link>
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Pipeline settings</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The platform is fixed at creation. Publish only after the platform and stage template are published.
        </p>
        <form action={updatePipeline} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <input type="hidden" name="id" value={pipeline.id} />
          <label>
            <span className={labelClass}>Platform</span>
            <select className={inputClass} defaultValue={pipeline.platform_id} disabled>
              {(platforms.data ?? []).map((platform) => (
                <option key={platform.id} value={platform.id}>{platform.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Name</span>
            <input className={inputClass} name="name" defaultValue={pipeline.name} disabled={!canManage} required />
          </label>
          <label>
            <span className={labelClass}>Slug</span>
            <input className={inputClass} defaultValue={pipeline.slug} disabled />
          </label>
          <label>
            <span className={labelClass}>Stage template</span>
            <select className={inputClass} name="stage_template_id" defaultValue={pipeline.stage_template_id ?? ""} disabled={!canManage}>
              <option value="">No template</option>
              {(templates.data ?? []).map((row) => (
                <option key={row.id} value={row.id}>{row.name} ({row.status})</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Domain label</span>
            <input className={inputClass} name="domain" defaultValue={pipeline.domain ?? ""} disabled={!canManage} />
          </label>
          <label>
            <span className={labelClass}>Domain slug</span>
            <input className={inputClass} name="domain_slug" defaultValue={pipeline.domain_slug ?? ""} disabled={!canManage} />
          </label>
          <label>
            <span className={labelClass}>Pipeline type</span>
            <input className={inputClass} name="pipeline_type" defaultValue={pipeline.pipeline_type ?? ""} disabled={!canManage} />
          </label>
          <label>
            <span className={labelClass}>End product</span>
            <input className={inputClass} name="end_product_type" defaultValue={pipeline.end_product_type ?? ""} disabled={!canManage} />
          </label>
          <label>
            <span className={labelClass}>Status</span>
            <select className={inputClass} name="status" defaultValue={pipeline.status} disabled={!canManage}>
              {["draft", "in_review", "approved", "published", "archived"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Display order</span>
            <input className={inputClass} name="display_order" type="number" defaultValue={pipeline.display_order} disabled={!canManage} />
          </label>
          <label>
            <span className={labelClass}>Hero image id</span>
            <input className={inputClass} name="hero_image_id" defaultValue={pipeline.hero_image_id ?? ""} disabled={!canManage} />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
            <input type="checkbox" name="featured" defaultChecked={pipeline.featured} disabled={!canManage} /> Featured
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
            <input type="checkbox" name="is_visible" defaultChecked={pipeline.is_visible} disabled={!canManage} /> Visible
          </label>
          <label className="md:col-span-2 xl:col-span-3">
            <span className={labelClass}>Description</span>
            <textarea className={inputClass} name="description" rows={3} defaultValue={pipeline.description ?? ""} disabled={!canManage} />
          </label>
          {canManage ? (
            <div className="md:col-span-2 xl:col-span-3">
              <button className={buttonClass} type="submit">Save pipeline</button>
            </div>
          ) : null}
        </form>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Stage template</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {template ? `${template.name} (${template.status})` : "No stage template attached."}
            </p>
          </div>
          {pipeline.stage_template_id ? (
            <Link href={`/pipelines/templates/${pipeline.stage_template_id}`} className={secondaryButtonClass}>
              Open template
            </Link>
          ) : null}
        </div>

        {(stages ?? []).length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">No stages yet. Add stages to the template before publishing the pipeline.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-line text-sm">
              <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Key</th>
                  <th className="px-3 py-2">Label</th>
                  <th className="px-3 py-2">Filter group</th>
                  <th className="px-3 py-2">Advanced</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(stages ?? []).map((stage) => (
                  <tr key={stage.id}>
                    <td className="px-3 py-2 text-ink-muted">{stage.position}</td>
                    <td className="px-3 py-2 font-mono text-xs">{stage.key}</td>
                    <td className="px-3 py-2">{stage.label}</td>
                    <td className="px-3 py-2 text-ink-muted">{stage.filter_group ?? "—"}</td>
                    <td className="px-3 py-2 text-ink-muted">{stage.is_advanced ? "Yes" : "No"}</td>
                    <td className="px-3 py-2 text-right">
                      {canManage ? (
                        <form action={deletePipelineStage}>
                          <input type="hidden" name="id" value={stage.id} />
                          <input type="hidden" name="template_id" value={stage.template_id} />
                          <button className="text-xs font-semibold text-red-700 hover:underline" type="submit">Delete</button>
                        </form>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {canManage && pipeline.stage_template_id ? (
          <form action={addPipelineStage} className="mt-5 grid gap-3 border-t border-line pt-4 md:grid-cols-6">
            <input type="hidden" name="template_id" value={pipeline.stage_template_id} />
            <label>
              <span className={labelClass}>Position</span>
              <input className={inputClass} name="position" type="number" required />
            </label>
            <label>
              <span className={labelClass}>Key</span>
              <input className={inputClass} name="key" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            <label>
              <span className={labelClass}>Label</span>
              <input className={inputClass} name="label" required />
            </label>
            <label>
              <span className={labelClass}>Filter group</span>
              <input className={inputClass} name="filter_group" />
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="is_advanced" /> Advanced
            </label>
            <div className="flex items-end">
              <button className={buttonClass} type="submit">Add stage</button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Programs</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Content Admin can create and edit drafts. Publishing requires a System Admin sign-off.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2">Program</th>
                <th className="px-3 py-2">Stage</th>
                <th className="px-3 py-2">Program status</th>
                <th className="px-3 py-2">Content status</th>
                <th className="px-3 py-2">Featured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(programs.data ?? []).map((program) => (
                <tr key={program.id}>
                  <td className="px-3 py-2">
                    <Link className="font-semibold text-ink hover:text-brand-deep" href={`/pipelines/programs/${program.id}`}>
                      {program.name}
                    </Link>
                    <span className="ml-2 font-mono text-xs text-ink-muted">{program.slug}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-muted">{program.current_stage_key ?? "—"}</td>
                  <td className="px-3 py-2 capitalize text-ink-muted">{program.status}</td>
                  <td className="px-3 py-2"><StatusBadge status={program.status_content} /></td>
                  <td className="px-3 py-2 text-ink-muted">{program.featured ? "Yes" : "No"}</td>
                </tr>
              ))}
              {(programs.data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-sm text-ink-muted">
                    No programs yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {canEditPrograms ? (
          <form action={createProgram} className="mt-5 grid gap-4 border-t border-line pt-4 md:grid-cols-2 xl:grid-cols-4">
            <input type="hidden" name="pipeline_id" value={pipeline.id} />
            <label>
              <span className={labelClass}>Name</span>
              <input className={inputClass} name="name" required />
            </label>
            <label>
              <span className={labelClass}>Slug</span>
              <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            <label>
              <span className={labelClass}>Program type</span>
              <input className={inputClass} name="program_type" />
            </label>
            <label>
              <span className={labelClass}>Scientific areas (comma separated)</span>
              <input className={inputClass} name="scientific_domain" />
            </label>
            <label>
              <span className={labelClass}>Current stage</span>
              <select className={inputClass} name="current_stage_key" defaultValue="">
                <option value="">Not confirmed</option>
                {(stages ?? []).map((stage) => (
                  <option key={stage.id} value={stage.key}>{stage.label}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Program status</span>
              <select className={inputClass} name="status" defaultValue="active">
                {PROGRAM_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Priority</span>
              <input className={inputClass} name="priority" type="number" defaultValue={0} />
            </label>
            <label>
              <span className={labelClass}>End product</span>
              <input className={inputClass} name="product_type" />
            </label>
            <label className="md:col-span-2 xl:col-span-4">
              <span className={labelClass}>Description</span>
              <textarea className={inputClass} name="description" rows={2} />
            </label>
            {canManage ? (
              <>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="featured" /> Featured
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="is_visible" defaultChecked /> Visible
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="show_in_public_lists" defaultChecked /> Show in public lists
                </label>
              </>
            ) : null}
            <div className="md:col-span-2 xl:col-span-4">
              <button className={buttonClass} type="submit">Create draft program</button>
            </div>
          </form>
        ) : (
          <p className="mt-4 border-t border-line pt-4 text-sm text-ink-muted">
            System Admin has read-only access to programs.
          </p>
        )}
      </section>
    </div>
  );
}

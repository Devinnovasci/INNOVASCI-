import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  addPipelineStage,
  deletePipelineStage,
  movePipelineStage,
  updatePipelineStage,
  updateStageTemplate,
} from "../../../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../../../ui";
import { StageOrderTable } from "./stage-order";

export const metadata = { title: "Stage template" };

export default async function StageTemplateAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireAdmin();
  const { data: template, error } = await supabase
    .from("pipeline_stage_templates")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!template) notFound();

  const [platform, stages, pipelines] = await Promise.all([
    template.platform_id
      ? supabase.from("platforms").select("id,name,slug").eq("id", template.platform_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("pipeline_stage_template_stages")
      .select("*")
      .eq("template_id", id)
      .order("position"),
    supabase.from("pipelines").select("id,name,slug,status").eq("stage_template_id", id),
  ]);

  const canManage = profile.role === "super_admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Stage template</p>
          <h1 className="text-2xl font-semibold text-ink">{template.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {platform.data ? `${platform.data.name} · ${platform.data.slug}` : "No platform"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={template.status} />
          <Link href="/pipelines" className={secondaryButtonClass}>Back to pipelines</Link>
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Template settings</h2>
        <form action={updateStageTemplate} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={template.id} />
          <label>
            <span className={labelClass}>Name</span>
            <input className={inputClass} name="name" defaultValue={template.name} disabled={!canManage} required />
          </label>
          <label>
            <span className={labelClass}>Status</span>
            <select className={inputClass} name="status" defaultValue={template.status} disabled={!canManage}>
              {["draft", "in_review", "approved", "published", "archived"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          {canManage ? (
            <div className="md:col-span-2">
              <button className={buttonClass} type="submit">Save template</button>
            </div>
          ) : null}
        </form>
        <p className="mt-3 text-xs text-ink-muted">
          A pipeline cannot publish until its template is published. Changing stages is blocked while a program
          uses a stage that would disappear.
        </p>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Stages</h2>
        {(stages.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">No stages yet.</p>
        ) : (
          <StageOrderTable stages={stages.data ?? []} templateId={template.id} canManage={canManage} />
        )}

        {canManage ? (
          <form action={updatePipelineStage} className="mt-5 grid gap-3 border-t border-line pt-4 md:grid-cols-7">
            <input type="hidden" name="template_id" value={template.id} />
            <label>
              <span className={labelClass}>Stage to edit</span>
              <select className={inputClass} name="id" required defaultValue="">
                <option value="" disabled>Select a stage</option>
                {(stages.data ?? []).map((stage) => (
                  <option key={stage.id} value={stage.id}>{stage.position}. {stage.label}</option>
                ))}
              </select>
            </label>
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
              <button className={secondaryButtonClass} type="submit">Save stage</button>
            </div>
          </form>
        ) : null}

        {canManage ? (
          <form action={addPipelineStage} className="mt-5 grid gap-3 border-t border-line pt-4 md:grid-cols-6">
            <input type="hidden" name="template_id" value={template.id} />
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
        <h2 className="font-semibold text-ink">Pipelines using this template</h2>
        {(pipelines.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">No pipeline uses this template yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {(pipelines.data ?? []).map((pipeline) => (
              <li key={pipeline.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link className="text-sm font-semibold text-ink hover:text-brand-deep" href={`/pipelines/${pipeline.id}`}>
                  {pipeline.name}
                </Link>
                <span className="font-mono text-xs text-ink-muted">{pipeline.slug}</span>
                <StatusBadge status={pipeline.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

import { Link } from "@/app/link";
import { requireAdmin } from "@/lib/auth";
import { createPipeline, createStageTemplate } from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass } from "../../ui";

export const metadata = { title: "Pipelines" };

export default async function PipelinesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const [pipelines, platforms, templates, programs] = await Promise.all([
    supabase.from("pipelines").select("*").order("display_order").order("name"),
    supabase.from("platforms").select("id,name,slug").order("name"),
    supabase.from("pipeline_stage_templates").select("*").order("name"),
    supabase.from("programs").select("id,pipeline_id"),
  ]);

  const platformNames = new Map((platforms.data ?? []).map((platform) => [platform.id, platform.name]));
  const templateNames = new Map((templates.data ?? []).map((template) => [template.id, template.name]));
  const programCounts = new Map<string, number>();
  for (const program of programs.data ?? []) {
    if (!program.pipeline_id) continue;
    programCounts.set(program.pipeline_id, (programCounts.get(program.pipeline_id) ?? 0) + 1);
  }
  const canManage = profile.role === "super_admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Pipeline Management System</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pipelines reference platform ids and own their stage templates, programs and governance fields.
          This module never creates a platform.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {canManage ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-lg border border-line bg-white p-5">
            <h2 className="font-semibold text-ink">New pipeline</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Create a draft pipeline against an existing platform. Publish only after the stage template is published.
            </p>
            <form action={createPipeline} className="mt-4 grid gap-4 md:grid-cols-2">
              <label>
                <span className={labelClass}>Platform</span>
                <select className={inputClass} name="platform_id" required defaultValue="">
                  <option value="" disabled>Select a platform</option>
                  {(platforms.data ?? []).map((platform) => (
                    <option key={platform.id} value={platform.id}>{platform.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Stage template</span>
                <select className={inputClass} name="stage_template_id" defaultValue="">
                  <option value="">No template yet</option>
                  {(templates.data ?? []).map((template) => (
                    <option key={template.id} value={template.id}>{template.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelClass}>Name</span>
                <input className={inputClass} name="name" required />
              </label>
              <label>
                <span className={labelClass}>Slug</span>
                <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
              </label>
              <label>
                <span className={labelClass}>Domain label (optional)</span>
                <input className={inputClass} name="domain" />
              </label>
              <label>
                <span className={labelClass}>Domain slug (optional)</span>
                <input className={inputClass} name="domain_slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" />
              </label>
              <label>
                <span className={labelClass}>Pipeline type</span>
                <input className={inputClass} name="pipeline_type" placeholder="therapeutic or agricultural" />
              </label>
              <label>
                <span className={labelClass}>End product</span>
                <input className={inputClass} name="end_product_type" />
              </label>
              <label className="md:col-span-2">
                <span className={labelClass}>Description</span>
                <textarea className={inputClass} name="description" rows={3} />
              </label>
              <label>
                <span className={labelClass}>Display order</span>
                <input className={inputClass} name="display_order" type="number" defaultValue={0} />
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="featured" /> Featured
              </label>
              <div className="md:col-span-2">
                <button className={buttonClass} type="submit">Create draft pipeline</button>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-line bg-white p-5">
            <h2 className="font-semibold text-ink">New stage template</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Templates belong to one platform. Add stages after creating the template, then publish it.
            </p>
            <form action={createStageTemplate} className="mt-4 grid gap-4">
              <label>
                <span className={labelClass}>Name</span>
                <input className={inputClass} name="name" required />
              </label>
              <label>
                <span className={labelClass}>Platform</span>
                <select className={inputClass} name="platform_id" defaultValue="">
                  <option value="">No platform</option>
                  {(platforms.data ?? []).map((platform) => (
                    <option key={platform.id} value={platform.id}>{platform.name}</option>
                  ))}
                </select>
              </label>
              <div>
                <button className={buttonClass} type="submit">Create draft template</button>
              </div>
            </form>
          </section>
        </div>
      ) : (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          {profile.role === "system_admin"
            ? "System Admin has read-only access to pipelines and programs."
            : "Only a Super Admin may create pipelines and stage templates."}
        </p>
      )}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Pipeline</th>
              <th className="px-4 py-3">Platform</th>
              <th className="px-4 py-3">Domain</th>
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Programs</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(pipelines.data ?? []).map((pipeline) => (
              <tr key={pipeline.id}>
                <td className="px-4 py-3">
                  <Link className="font-semibold text-ink hover:text-brand-deep" href={`/pipelines/${pipeline.id}`}>
                    {pipeline.name}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-ink-muted">{pipeline.slug}</span>
                </td>
                <td className="px-4 py-3 text-ink-muted">{platformNames.get(pipeline.platform_id) ?? "Unknown"}</td>
                <td className="px-4 py-3 text-ink-muted">{pipeline.domain ?? "—"}</td>
                <td className="px-4 py-3 text-ink-muted">
                  {pipeline.stage_template_id ? (
                    <Link className="hover:text-brand-deep" href={`/pipelines/templates/${pipeline.stage_template_id}`}>
                      {templateNames.get(pipeline.stage_template_id) ?? "Unknown"}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 text-ink-muted">{programCounts.get(pipeline.id) ?? 0}</td>
                <td className="px-4 py-3"><StatusBadge status={pipeline.status} /></td>
                <td className="px-4 py-3 text-xs text-ink-muted">{new Date(pipeline.updated_at).toLocaleString()}</td>
              </tr>
            ))}
            {(pipelines.data ?? []).length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-ink-muted">
                  No pipelines yet. Create a draft pipeline to begin.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Stage templates</h2>
        <ul className="mt-3 divide-y divide-line">
          {(templates.data ?? []).map((template) => (
            <li key={template.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <Link className="text-sm font-semibold text-ink hover:text-brand-deep" href={`/pipelines/templates/${template.id}`}>
                {template.name}
              </Link>
              <span className="text-xs text-ink-muted">{platformNames.get(template.platform_id ?? "") ?? "No platform"}</span>
              <StatusBadge status={template.status} />
            </li>
          ))}
          {(templates.data ?? []).length === 0 ? (
            <li className="py-2 text-sm text-ink-muted">No stage templates yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

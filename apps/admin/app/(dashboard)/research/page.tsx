import { Link } from "@/app/link";
import { requireAdmin } from "@/lib/auth";
import type { ResearchHubContent } from "@innovasci/db";
import {
  linkLaboratoryPlatform,
  refreshResearchImpact,
  unlinkLaboratoryPlatform,
  updateResearchFeatured,
  updateResearchHubSection,
  upsertResearchSeo,
} from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Research" };

const SECTION_KEYS = ["hero", "overview", "institute", "impact", "cta", "navigation"] as const;
const SECTION_LABELS: Record<(typeof SECTION_KEYS)[number], string> = {
  hero: "01 Hero",
  overview: "02 Research overview",
  institute: "03 IIR&D identity",
  impact: "15 Research impact",
  cta: "16 CTA",
  navigation: "14 Opportunities & navigation",
};

function sectionByKey(rows: ResearchHubContent[], key: string): ResearchHubContent | undefined {
  return rows.find((row) => row.section_key === key);
}
function jsonText(value: unknown): string {
  return JSON.stringify(value ?? {}, null, 2);
}

export default async function ResearchAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const canEdit = profile.role !== "system_admin";
  const canManage = profile.role === "super_admin";

  const [
    hubResult,
    departmentsResult,
    laboratoriesResult,
    programsResult,
    projectsResult,
    publicationsResult,
    researchersResult,
    platformsResult,
    linksResult,
    seoResult,
    impactResult,
  ] = await Promise.all([
    supabase.from("research_hub_content").select("*").order("display_order"),
    supabase.from("departments").select("id,name,slug").order("name"),
    supabase.from("laboratories").select("id,name,slug,department_id,platform_id").order("name"),
    supabase.from("research_programs").select("id,name,slug").order("name"),
    supabase.from("research_projects").select("id,name,slug").order("name"),
    supabase.from("publications").select("id,title,slug,published_year").order("published_year", { ascending: false }),
    supabase.from("researchers").select("id,name,slug").order("name"),
    supabase.from("platforms").select("id,name,slug").order("name"),
    supabase.from("laboratory_platforms").select("*").order("display_order"),
    supabase.from("seo_meta").select("*").eq("content_type", "research_hub").maybeSingle(),
    supabase.from("mv_research_impact").select("*"),
  ]);

  const iirdBranch = await supabase
    .from("branches")
    .select("id")
    .eq("slug", "innova-sci-institute-of-research-development")
    .maybeSingle();

  const hub = hubResult.data ?? [];
  const institute = sectionByKey(hub, "institute");
  const seo = seoResult.data;
  const departments = departmentsResult.data ?? [];
  const laboratories = laboratoriesResult.data ?? [];
  const programs = programsResult.data ?? [];
  const projects = projectsResult.data ?? [];
  const publications = publicationsResult.data ?? [];
  const researchers = researchersResult.data ?? [];
  const platforms = platformsResult.data ?? [];
  const links = linksResult.data ?? [];
  const impact = impactResult.data ?? [];
  const labById = new Map(laboratories.map((lab) => [lab.id, lab]));
  const platformById = new Map(platforms.map((platform) => [platform.id, platform]));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Research Management System</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Research hub content, featured records, laboratory platform links and SEO. Published records only reach the public hub.
          </p>
        </div>
        {iirdBranch.data ? (
          <Link className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-brand-deep" href={`/branches/${iirdBranch.data.id}/records`}>
            IIR&amp;D structured records
          </Link>
        ) : null}
      </div>

      <Notice error={params.error} ok={params.ok} />

      {!canEdit ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin has read-only access to research content. You may refresh the impact materialized view and review cache state.
        </p>
      ) : null}

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Impact cache</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Public counters read <code>mv_research_impact</code>. pg_cron refreshes it every 15 minutes; this action refreshes it now.
            </p>
          </div>
          <form action={refreshResearchImpact}>
            <button className={secondaryButtonClass} type="submit">Refresh now</button>
          </form>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {impact.map((row) => (
            <div key={row.metric} className="rounded-md border border-line p-3">
              <dt className="text-xs text-ink-muted">{row.metric}</dt>
              <dd className="text-xl font-semibold text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Locked hub sections</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Section order is fixed. Content is JSON validated by the RMS. Content Admin saves drafts or submits for review; Super Admin publishes.
          </p>
        </div>
        {SECTION_KEYS.map((key) => {
          const row = sectionByKey(hub, key);
          if (!row) {
            return (
              <div key={key} className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                Missing section row: {SECTION_LABELS[key]}. Re-run the research hub seed.
              </div>
            );
          }
          return (
            <details key={key} className="rounded-lg border border-line bg-white p-5" open={key === "hero"}>
              <summary className="cursor-pointer font-semibold text-ink">
                {SECTION_LABELS[key]} <span className="ml-2 text-xs font-normal text-ink-muted">/{row.section_key}</span>
                <span className="ml-2"><StatusBadge status={row.status} /></span>
              </summary>
              <form action={updateResearchHubSection} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={row.id} />
                {canManage ? <input type="hidden" name="featured_institute_id" value={row.featured_institute_id ?? ""} /> : null}
                <label className="block">
                  <span className={labelClass}>Content JSON</span>
                  <textarea className={`${inputClass} font-mono`} name="content" rows={14} defaultValue={jsonText(row.content)} disabled={!canEdit} />
                </label>
                {key === "impact" ? (
                  <label className="block">
                    <span className={labelClass}>Impact metric configuration</span>
                    <textarea className={`${inputClass} font-mono`} name="impact_config" rows={8} defaultValue={jsonText(row.impact_config)} disabled={!canEdit} />
                  </label>
                ) : null}
                <div className="grid gap-4 md:grid-cols-3">
                  <label>
                    <span className={labelClass}>Status</span>
                    <select className={inputClass} name="status" defaultValue={row.status} disabled={!canEdit}>
                      {(canManage ? ["draft", "in_review", "approved", "published", "archived"] : ["draft", "in_review"]).map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Display order</span>
                    <input className={inputClass} name="display_order" type="number" defaultValue={row.display_order} disabled={!canEdit} />
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                    <input type="checkbox" name="is_visible" defaultChecked={row.is_visible} disabled={!canEdit} /> Visible
                  </label>
                </div>
                {canEdit ? <button className={buttonClass} type="submit">Save section</button> : null}
              </form>
            </details>
          );
        })}
      </section>

      {canManage && institute ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Featured research</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Featured ids must reference published records. The database removes ids that stop being published. Super Admin only.
          </p>
          <form action={updateResearchFeatured} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <input type="hidden" name="id" value={institute.id} />
            <label>
              <span className={labelClass}>Departments</span>
              <select className={inputClass} name="featured_department_ids" multiple size={6} defaultValue={institute.featured_department_ids ?? []}>
                {departments.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Laboratories</span>
              <select className={inputClass} name="featured_laboratory_ids" multiple size={6} defaultValue={institute.featured_laboratory_ids ?? []}>
                {laboratories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Programs</span>
              <select className={inputClass} name="featured_program_ids" multiple size={6} defaultValue={institute.featured_program_ids ?? []}>
                {programs.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Projects</span>
              <select className={inputClass} name="featured_project_ids" multiple size={6} defaultValue={institute.featured_project_ids ?? []}>
                {projects.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Publications</span>
              <select className={inputClass} name="featured_publication_ids" multiple size={6} defaultValue={institute.featured_publication_ids ?? []}>
                {publications.map((row) => <option key={row.id} value={row.id}>{row.title} ({row.published_year})</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Researchers</span>
              <select className={inputClass} name="featured_researcher_ids" multiple size={6} defaultValue={institute.featured_researcher_ids ?? []}>
                {researchers.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <div className="md:col-span-2 xl:col-span-3">
              <button className={buttonClass} type="submit">Save featured research</button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Laboratory platform links</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The primary <code>laboratories.platform_id</code> and additional <code>laboratory_platforms</code> links both render as &ldquo;Uses&rdquo; on the public hub. Super Admin only.
        </p>
        {canManage ? (
          <form action={linkLaboratoryPlatform} className="mt-4 grid gap-4 md:grid-cols-4">
            <label>
              <span className={labelClass}>Laboratory</span>
              <select className={inputClass} name="laboratory_id" required defaultValue="">
                <option value="" disabled>Select a laboratory</option>
                {laboratories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Platform</span>
              <select className={inputClass} name="platform_id" required defaultValue="">
                <option value="" disabled>Select a platform</option>
                {platforms.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label>
              <span className={labelClass}>Display order</span>
              <input className={inputClass} name="display_order" type="number" defaultValue={0} />
            </label>
            <div className="self-end pb-2">
              <button className={buttonClass} type="submit">Link platform</button>
            </div>
          </form>
        ) : null}
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2">Laboratory</th>
                <th className="px-3 py-2">Platform</th>
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {links.length === 0 ? (
                <tr><td className="px-3 py-4 text-ink-muted" colSpan={5}>No additional laboratory platform links.</td></tr>
              ) : links.map((link) => (
                <tr key={link.id}>
                  <td className="px-3 py-3">{labById.get(link.laboratory_id)?.name ?? link.laboratory_id}</td>
                  <td className="px-3 py-3">{platformById.get(link.platform_id)?.name ?? link.platform_id}</td>
                  <td className="px-3 py-3">{link.display_order}</td>
                  <td className="px-3 py-3"><StatusBadge status={link.status} /></td>
                  <td className="px-3 py-3">
                    {canManage ? (
                      <form action={unlinkLaboratoryPlatform}>
                        <input type="hidden" name="laboratory_id" value={link.laboratory_id} />
                        <input type="hidden" name="platform_id" value={link.platform_id} />
                        <button className={secondaryButtonClass} type="submit">Remove</button>
                      </form>
                    ) : <span className="text-ink-muted">Read only</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Research hub SEO</h2>
        <p className="mt-1 text-sm text-ink-muted">Metadata is stored in <code>seo_meta</code> with content type <code>research_hub</code>.</p>
        <form action={upsertResearchSeo} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="content_id" value={seo?.content_id ?? institute?.id ?? hub[0]?.id ?? ""} />
          <label>
            <span className={labelClass}>Title</span>
            <input className={inputClass} name="title" defaultValue={seo?.title ?? ""} disabled={!canEdit} />
          </label>
          <label>
            <span className={labelClass}>Canonical path</span>
            <input className={inputClass} name="canonical_path" defaultValue={seo?.canonical_path ?? "/research"} disabled={!canEdit} />
          </label>
          <label className="md:col-span-2">
            <span className={labelClass}>Description</span>
            <textarea className={inputClass} name="description" rows={3} defaultValue={seo?.description ?? ""} disabled={!canEdit} />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="noindex" defaultChecked={seo?.noindex ?? false} disabled={!canEdit} /> No index
          </label>
          {canEdit ? <div className="md:col-span-2"><button className={buttonClass} type="submit">Save SEO</button></div> : null}
        </form>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Research index health</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs text-ink-muted">Departments</dt><dd className="text-xl font-semibold text-ink">{departments.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Laboratories</dt><dd className="text-xl font-semibold text-ink">{laboratories.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Programs</dt><dd className="text-xl font-semibold text-ink">{programs.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Projects</dt><dd className="text-xl font-semibold text-ink">{projects.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Publications</dt><dd className="text-xl font-semibold text-ink">{publications.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Researchers</dt><dd className="text-xl font-semibold text-ink">{researchers.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Hub sections</dt><dd className="text-xl font-semibold text-ink">{hub.length}</dd></div>
          <div><dt className="text-xs text-ink-muted">Platform links</dt><dd className="text-xl font-semibold text-ink">{links.length}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-ink-muted">
          Public reads use tagged Next.js caches (<code>research</code>, <code>nav</code>) and <code>mv_research_impact</code>. Revalidation is performed by <code>/api/revalidate</code> and the Supabase Edge Functions.
        </p>
      </section>
    </div>
  );
}

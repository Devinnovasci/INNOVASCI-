import { Link } from "@/app/link";
import { requireAdmin } from "@/lib/auth";
import { PLATFORM_TYPES, PLATFORM_TYPE_LABELS, CONTENT_STATUSES } from "@/lib/constants";
import { createPlatform } from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass } from "../../ui";

export const metadata = { title: "Platform registry" };

export default async function PlatformsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const [platforms, categories] = await Promise.all([
    supabase.from("platforms").select("*").order("display_order").order("name"),
    supabase.from("platform_categories").select("id, name").order("display_order"),
  ]);
  const categoryNames = new Map((categories.data ?? []).map((category) => [category.id, category.name]));
  const canCreate = profile.role !== "system_admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Platform registry</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Every public platform comes from this table. Pipelines only reference platform ids.
          </p>
        </div>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {canCreate ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">New platform</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Content Admin creates a draft shell. A Super Admin assigns the category, type and routing.
          </p>
          <form action={createPlatform} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label>
              <span className={labelClass}>Name</span>
              <input className={inputClass} name="name" required />
            </label>
            <label>
              <span className={labelClass}>Slug</span>
              <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            {profile.role === "super_admin" ? (
              <>
                <label>
                  <span className={labelClass}>Category</span>
                  <select className={inputClass} name="category_id" defaultValue="">
                    <option value="">No category (draft only)</option>
                    {(categories.data ?? []).map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Platform type</span>
                  <select className={inputClass} name="platform_type" defaultValue="other">
                    {PLATFORM_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {PLATFORM_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Status</span>
                  <select className={inputClass} name="status" defaultValue="draft">
                    {CONTENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Display order</span>
                  <input className={inputClass} name="display_order" type="number" defaultValue={0} />
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                  <input type="checkbox" name="is_visible" defaultChecked /> Visible
                </label>
              </>
            ) : null}
            <div className="flex items-end">
              <button className={buttonClass} type="submit">
                Create draft
              </button>
            </div>
          </form>
        </section>
      ) : (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin has read-only access to platform content.
        </p>
      )}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Platform</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(platforms.data ?? []).map((platform) => (
              <tr key={platform.id}>
                <td className="px-4 py-3">
                  <Link className="font-semibold text-ink hover:text-brand-deep" href={`/platforms/${platform.id}`}>
                    {platform.name}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-ink-muted">{platform.slug}</span>
                </td>
                <td className="px-4 py-3 text-ink-muted">
                  {platform.category_id ? (categoryNames.get(platform.category_id) ?? "Unknown") : "—"}
                </td>
                <td className="px-4 py-3 text-ink-muted">{PLATFORM_TYPE_LABELS[platform.platform_type]}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={platform.status} />
                  {platform.is_demo ? <span className="ml-2 text-xs text-ink-muted">demo</span> : null}
                </td>
                <td className="px-4 py-3 text-xs text-ink-muted">
                  {new Date(platform.updated_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

import { requireAdmin } from "@/lib/auth";
import { CONTENT_STATUSES } from "@/lib/constants";
import { createCategory, updateCategory } from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass } from "../../ui";

export const metadata = { title: "Categories" };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const { data: categories } = await supabase.from("platform_categories").select("*").order("display_order");
  const isSuper = profile.role === "super_admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Category management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Category names drive the public mega menu, landing page and footer. Only a Super Admin may edit them.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {isSuper ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">New category</h2>
          <form action={createCategory} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <label>
              <span className={labelClass}>Name</span>
              <input className={inputClass} name="name" required />
            </label>
            <label>
              <span className={labelClass}>Slug</span>
              <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            <label>
              <span className={labelClass}>Display order</span>
              <input className={inputClass} name="display_order" type="number" required />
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
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-2 pb-2 text-sm text-ink">
                <input type="checkbox" name="is_visible" defaultChecked /> Visible
              </label>
              <button className={buttonClass} type="submit">
                Create
              </button>
            </div>
            <label className="md:col-span-2 xl:col-span-5">
              <span className={labelClass}>Description</span>
              <textarea className={inputClass} name="description" rows={2} />
            </label>
          </form>
        </section>
      ) : (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          Only a Super Admin may create or edit categories.
        </p>
      )}

      <section className="space-y-4">
        {(categories ?? []).map((category) => (
          <form key={category.id} action={updateCategory} className="rounded-lg border border-line bg-white p-5">
            <input type="hidden" name="id" value={category.id} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-ink">{category.name}</h2>
              <StatusBadge status={category.status} />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <label>
                <span className={labelClass}>Name</span>
                <input className={inputClass} name="name" defaultValue={category.name} disabled={!isSuper} required />
              </label>
              <label>
                <span className={labelClass}>Slug</span>
                <input className={inputClass} defaultValue={category.slug} disabled readOnly />
              </label>
              <label>
                <span className={labelClass}>Display order</span>
                <input
                  className={inputClass}
                  name="display_order"
                  type="number"
                  defaultValue={category.display_order}
                  disabled={!isSuper}
                />
              </label>
              <label>
                <span className={labelClass}>Status</span>
                <select className={inputClass} name="status" defaultValue={category.status} disabled={!isSuper}>
                  {CONTENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="is_visible" defaultChecked={category.is_visible} disabled={!isSuper} /> Visible
              </label>
              <label className="md:col-span-2 xl:col-span-5">
                <span className={labelClass}>Description</span>
                <textarea
                  className={inputClass}
                  name="description"
                  rows={2}
                  defaultValue={category.description ?? ""}
                  disabled={!isSuper}
                />
              </label>
            </div>
            {isSuper ? (
              <button className={`${buttonClass} mt-4`} type="submit">
                Save category
              </button>
            ) : null}
          </form>
        ))}
      </section>
    </div>
  );
}

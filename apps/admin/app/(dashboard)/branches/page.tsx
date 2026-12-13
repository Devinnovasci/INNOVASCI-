import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import {
  BRANCH_DESTINATIONS,
  BRANCH_DESTINATION_LABELS,
  BRANCH_ENTITY_LABELS,
  BRANCH_ENTITY_TYPES,
  BRANCH_LAUNCH_BEHAVIORS,
  BRANCH_LAUNCH_STATUSES,
  BRANCH_LAUNCH_STATUS_LABELS,
  CONTENT_STATUSES,
} from "@/lib/constants";
import { createBranch, createBranchCategory, updateBranchCategory } from "../../branch-actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Branches (BPMS)" };

export default async function BranchesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const [categories, branches] = await Promise.all([
    supabase.from("branch_categories").select("*").order("display_order"),
    supabase.from("branches").select("*").order("display_order").order("name"),
  ]);
  const categoryNames = new Map((categories.data ?? []).map((category) => [category.id, category.name]));
  const isSuper = profile.role === "super_admin";
  const publicBase = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Branches (BPMS)</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Categories and branch entities are data. The public page has no per-entity code.
          </p>
        </div>
        <a className={secondaryButtonClass} href={`${publicBase}/branches`} target="_blank" rel="noreferrer">
          Open public page
        </a>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {!isSuper ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          {profile.role === "system_admin"
            ? "System Admin has read-only access to branch content."
            : "Content Admin may edit branch copy and submit drafts for review. Categories, routing, visibility, ordering and publishing stay with a Super Admin."}
        </p>
      ) : null}

      {isSuper ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">New branch category</h2>
          <p className="mt-1 text-sm text-ink-muted">
            A fourth or later category appears on /branches after it is published with at least one published entity.
          </p>
          <form action={createBranchCategory} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label>
              <span className={labelClass}>Name</span>
              <input className={inputClass} name="name" required />
            </label>
            <label>
              <span className={labelClass}>Slug</span>
              <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            <label>
              <span className={labelClass}>Tagline</span>
              <input className={inputClass} name="tagline" />
            </label>
            <label>
              <span className={labelClass}>Order</span>
              <input className={inputClass} name="display_order" type="number" defaultValue={0} />
            </label>
            <label className="md:col-span-2">
              <span className={labelClass}>Description</span>
              <textarea className={inputClass} name="description" rows={2} />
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
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="is_visible" defaultChecked /> Visible
            </label>
            <div className="flex items-end">
              <button className={buttonClass} type="submit">
                Create category
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Entities</th>
              <th className="px-4 py-3">Status</th>
              {isSuper ? <th className="px-4 py-3">Save</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(categories.data ?? []).map((category) => (
              <tr key={category.id}>
                <td className="px-4 py-3 align-top">
                  {isSuper ? (
                    <form action={updateBranchCategory} className="space-y-2">
                      <input type="hidden" name="id" value={category.id} />
                      <input className={inputClass} name="name" defaultValue={category.name} required />
                      <input className={inputClass} name="tagline" defaultValue={category.tagline ?? ""} />
                      <textarea className={inputClass} name="description" rows={2} defaultValue={category.description ?? ""} />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label>
                          <span className={labelClass}>Order</span>
                          <input className={inputClass} name="display_order" type="number" defaultValue={category.display_order} />
                        </label>
                        <label>
                          <span className={labelClass}>Status</span>
                          <select className={inputClass} name="status" defaultValue={category.status}>
                            {CONTENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-ink">
                        <input type="checkbox" name="is_visible" defaultChecked={category.is_visible} /> Visible
                      </label>
                      <p className="font-mono text-xs text-ink-muted">{category.slug}</p>
                      <button className={secondaryButtonClass} type="submit">
                        Save category
                      </button>
                    </form>
                  ) : (
                    <>
                      <p className="font-semibold text-ink">{category.name}</p>
                      <p className="font-mono text-xs text-ink-muted">{category.slug}</p>
                    </>
                  )}
                </td>
                <td className="px-4 py-3 align-top text-ink-muted">
                  {(branches.data ?? []).filter((branch) => branch.category_id === category.id).length}
                </td>
                <td className="px-4 py-3 align-top">
                  <StatusBadge status={category.status} />
                </td>
                {isSuper ? <td className="px-4 py-3 align-top text-xs text-ink-muted">Inline editor</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {isSuper ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">New branch entity</h2>
          <form action={createBranch} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label>
              <span className={labelClass}>Name</span>
              <input className={inputClass} name="name" required />
            </label>
            <label>
              <span className={labelClass}>Short name</span>
              <input className={inputClass} name="short_name" />
            </label>
            <label>
              <span className={labelClass}>Slug</span>
              <input className={inputClass} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
            </label>
            <label>
              <span className={labelClass}>Category</span>
              <select className={inputClass} name="category_id" required defaultValue="">
                <option value="" disabled>
                  Select category
                </option>
                {(categories.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Entity type</span>
              <select className={inputClass} name="entity_type" defaultValue="BRANCH">
                {BRANCH_ENTITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {BRANCH_ENTITY_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Destination</span>
              <select className={inputClass} name="destination_type" defaultValue="INTERNAL">
                {BRANCH_DESTINATIONS.map((destination) => (
                  <option key={destination} value={destination}>
                    {BRANCH_DESTINATION_LABELS[destination]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Internal route</span>
              <input className={inputClass} name="internal_route" placeholder="/research/iird" />
            </label>
            <label>
              <span className={labelClass}>External URL</span>
              <input className={inputClass} name="external_url" type="url" placeholder="https://" />
            </label>
            <label>
              <span className={labelClass}>Launch state</span>
              <select className={inputClass} name="launch_status" defaultValue="launching_soon">
                {BRANCH_LAUNCH_STATUSES.map((state) => (
                  <option key={state} value={state}>
                    {BRANCH_LAUNCH_STATUS_LABELS[state]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Launch date</span>
              <input className={inputClass} name="launch_date" type="date" />
            </label>
            <label>
              <span className={labelClass}>Launch</span>
              <select className={inputClass} name="launch_behavior" defaultValue="same_tab">
                {BRANCH_LAUNCH_BEHAVIORS.map((behavior) => (
                  <option key={behavior} value={behavior}>
                    {behavior}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Order</span>
              <input className={inputClass} name="display_order" type="number" defaultValue={0} />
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
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="is_visible" defaultChecked /> Visible
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="featured" /> Featured
            </label>
            <div className="flex items-end">
              <button className={buttonClass} type="submit">
                Create branch
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Destination</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(branches.data ?? []).map((branch) => (
              <tr key={branch.id}>
                <td className="px-4 py-3">
                  <Link className="font-semibold text-ink hover:text-brand-deep" href={`/branches/${branch.id}`}>
                    {branch.name}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-ink-muted">{branch.short_name ?? branch.slug}</span>
                </td>
                <td className="px-4 py-3 text-ink-muted">
                  {branch.category_id ? (categoryNames.get(branch.category_id) ?? "Unknown") : "—"}
                </td>
                <td className="px-4 py-3 text-ink-muted">{BRANCH_ENTITY_LABELS[branch.entity_type]}</td>
                <td className="px-4 py-3 text-ink-muted">
                  {BRANCH_DESTINATION_LABELS[branch.destination_type]}
                  <span className="ml-2 font-mono text-xs">
                    {branch.destination_type === "INTERNAL" ? branch.internal_route : branch.external_url}
                  </span>
                  {branch.destination_type === "EXTERNAL" ? (
                    <span className="ml-2 text-xs text-ink-muted">
                      {BRANCH_LAUNCH_STATUS_LABELS[branch.launch_status] ?? branch.launch_status}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={branch.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

import { Link } from "@/app/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_STATUSES } from "@/lib/constants";
import {
  createBranchNavItem,
  createBranchPage,
  deleteBranchNavItem,
  updateBranchNavItem,
  updateBranchPage,
} from "../../../../branch-actions";
import { Field, Notice, StatusBadge, buttonClass, inputClass, secondaryButtonClass } from "../../../../ui";

export const metadata = { title: "Branch content" };

export default async function BranchContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const branch = await supabase.from("branches").select("*").eq("id", id).maybeSingle();
  if (!branch.data) notFound();
  const base = branch.data.internal_route;
  if (!base) notFound();

  const [pages, nav] = await Promise.all([
    supabase.from("pages").select("*").like("route", `${base}%`).order("route"),
    supabase.from("branch_nav_items").select("*").eq("branch_id", id).order("display_order"),
  ]);

  const isSuper = profile.role === "super_admin";
  const canEdit = profile.role !== "system_admin";
  const statusOptions = isSuper ? CONTENT_STATUSES : (["draft", "in_review"] as const);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">Branch content</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{branch.data.name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-muted">{base}</p>
        </div>
        <div className="flex gap-3">
          <Link className={secondaryButtonClass} href={`/branches/${id}`}>
            Branch settings
          </Link>
          <Link className={secondaryButtonClass} href="/branches">
            Back to BPMS
          </Link>
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      {!canEdit ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin cannot edit branch content. This screen is read-only.
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border border-line bg-white p-5">
        <div>
          <h2 className="text-lg font-semibold text-ink">Pages</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Page text lives in the CMS. Publish a page only after its content is approved.
          </p>
        </div>
        <div className="space-y-3">
          {(pages.data ?? []).map((page) => (
            <form key={page.id} action={updateBranchPage} className="grid gap-3 rounded-md border border-line p-4 md:grid-cols-[minmax(0,1fr)_10rem_8rem_auto]">
              <input type="hidden" name="id" value={page.id} />
              <input type="hidden" name="branch_id" value={id} />
              <Field label={`Title · ${page.route}`}>
                <input className={inputClass} name="title" defaultValue={page.title} disabled={!canEdit} required />
              </Field>
              <Field label="Status">
                <select className={inputClass} name="status" defaultValue={page.status} disabled={!canEdit}>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
                <input type="checkbox" name="is_visible" defaultChecked={page.is_visible} disabled={!canEdit} /> Visible
              </label>
              <div className="flex items-end pb-1">
                <button className={buttonClass} type="submit" disabled={!canEdit}>
                  Save page
                </button>
              </div>
            </form>
          ))}
          {(pages.data ?? []).length === 0 ? (
            <p className="text-sm text-ink-muted">No pages exist under this branch yet.</p>
          ) : null}
        </div>

        {canEdit ? (
          <form action={createBranchPage} className="grid gap-3 border-t border-line pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <input type="hidden" name="branch_id" value={id} />
            <Field label="New page title">
              <input className={inputClass} name="title" required />
            </Field>
            <Field label="Route" hint={`Must start with ${base}`}>
              <input className={inputClass} name="route" defaultValue={`${base}/new-page`} required />
            </Field>
            <div className="flex items-end pb-1">
              <button className={buttonClass} type="submit">
                Create draft
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="space-y-4 rounded-lg border border-line bg-white p-5">
        <div>
          <h2 className="text-lg font-semibold text-ink">Navigation</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Navigation items appear only when both the item and its page are published.
          </p>
        </div>
        <div className="space-y-3">
          {(nav.data ?? []).map((item) => (
            <div key={item.id} className="grid gap-3 rounded-md border border-line p-4 md:grid-cols-[minmax(0,1fr)_9rem_5rem_auto_auto]">
              <form action={updateBranchNavItem} className="contents">
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="branch_id" value={id} />
                <Field label={`Label · ${item.route}`}>
                  <input className={inputClass} name="label" defaultValue={item.label} disabled={!isSuper} required />
                </Field>
                <Field label="Group">
                  <input className={inputClass} name="group_label" defaultValue={item.group_label ?? ""} disabled={!isSuper} />
                </Field>
                <Field label="Order">
                  <input className={inputClass} name="display_order" type="number" defaultValue={item.display_order} disabled={!isSuper} />
                </Field>
                <Field label="Status">
                  <select className={inputClass} name="status" defaultValue={item.status} disabled={!isSuper}>
                    {CONTENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="flex items-end gap-2 pb-1">
                  <label className="flex items-center gap-1 text-sm text-ink">
                    <input type="checkbox" name="is_visible" defaultChecked={item.is_visible} disabled={!isSuper} /> Visible
                  </label>
                  <button className={buttonClass} type="submit" disabled={!isSuper}>
                    Save
                  </button>
                </div>
              </form>
              {isSuper ? (
                <form action={deleteBranchNavItem} className="flex items-end pb-1">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="branch_id" value={id} />
                  <button className={secondaryButtonClass} type="submit">
                    Remove
                  </button>
                </form>
              ) : null}
            </div>
          ))}
          {(nav.data ?? []).length === 0 ? (
            <p className="text-sm text-ink-muted">No navigation items exist for this branch.</p>
          ) : null}
        </div>

        {isSuper ? (
          <form action={createBranchNavItem} className="grid gap-3 border-t border-line pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem_auto]">
            <input type="hidden" name="branch_id" value={id} />
            <Field label="New item label">
              <input className={inputClass} name="label" required />
            </Field>
            <Field label="Route" hint={`Must start with ${base}`}>
              <input className={inputClass} name="route" defaultValue={base} required />
            </Field>
            <Field label="Order">
              <input className={inputClass} name="display_order" type="number" defaultValue={0} />
            </Field>
            <div className="flex items-end pb-1">
              <button className={buttonClass} type="submit">
                Add item
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Structured records</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Pipeline assets, products, partners, research teams, posts, positions, transfers and lifecycle data have
              typed records and publish gates. This screen manages page copy and navigation only.
            </p>
          </div>
          <Link className={buttonClass} href={`/branches/${id}/records`}>
            Open structured records
          </Link>
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Status badge: <StatusBadge status={branch.data.status} />
        </p>
      </section>
    </div>
  );
}

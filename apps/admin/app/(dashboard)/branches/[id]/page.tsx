import Link from "next/link";
import { notFound } from "next/navigation";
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
import {
  addBranchMedia,
  removeBranchMedia,
  updateBranch,
  upsertBranchSeo,
  validateBranchExternalUrl,
} from "../../../branch-actions";
import { Field, Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../../ui";

export const metadata = { title: "Branch editor" };

export default async function BranchEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, profile } = await requireAdmin();

  const [branchResult, categories, media, seo, branchMedia] = await Promise.all([
    supabase.from("branches").select("*").eq("id", id).maybeSingle(),
    supabase.from("branch_categories").select("id, name").order("display_order"),
    supabase.from("media_assets").select("id, file_name, alt_text").order("file_name"),
    supabase.from("seo_meta").select("*").eq("content_type", "branches").eq("content_id", id).maybeSingle(),
    supabase.from("branch_media").select("*").eq("branch_id", id).order("display_order"),
  ]);

  const branch = branchResult.data;
  if (!branch) notFound();

  const isSuper = profile.role === "super_admin";
  const canEdit = profile.role !== "system_admin";
  const statusOptions = isSuper ? CONTENT_STATUSES : (["draft", "in_review"] as const);
  const publicBase = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const mediaNames = new Map((media.data ?? []).map((asset) => [asset.id, asset.file_name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">Branch entity</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{branch.name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-muted">
            {branch.slug} · {BRANCH_ENTITY_LABELS[branch.entity_type]} ·{" "}
            {BRANCH_DESTINATION_LABELS[branch.destination_type]}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={branch.status} />
          {branch.status === "published" ? (
            <a className={secondaryButtonClass} href={`${publicBase}/branches`} target="_blank" rel="noreferrer">
              View public page
            </a>
          ) : null}
          <Link className={secondaryButtonClass} href={`/branches/${branch.id}/content`}>
            Manage content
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

      <form action={updateBranch} className="space-y-5 rounded-lg border border-line bg-white p-5">
        <input type="hidden" name="id" value={branch.id} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} name="name" defaultValue={branch.name} disabled={!canEdit} required />
          </Field>
          <Field label="Short name" hint="Examples: ISOU, IIR&D, IAI&ST.">
            <input className={inputClass} name="short_name" defaultValue={branch.short_name ?? ""} disabled={!canEdit} />
          </Field>
          <Field label="Tagline">
            <input className={inputClass} name="tagline" defaultValue={branch.tagline ?? ""} disabled={!canEdit} />
          </Field>
          <Field label="CTA label" hint="Empty uses a generic Open/Explore label derived from the name.">
            <input className={inputClass} name="cta_label" defaultValue={branch.cta_label ?? ""} disabled={!canEdit} />
          </Field>
        </div>

        <Field label="Short description">
          <textarea
            className={inputClass}
            name="short_description"
            rows={3}
            defaultValue={branch.short_description ?? ""}
            disabled={!canEdit}
          />
        </Field>
        <Field label="Long description" hint="Plain text. Blank lines become paragraphs on the public page.">
          <textarea
            className={inputClass}
            name="long_description"
            rows={8}
            defaultValue={branch.long_description ?? ""}
            disabled={!canEdit}
          />
        </Field>
        <Field label="Key focus areas" hint="Comma or line separated. Rendered as chips.">
          <textarea
            className={inputClass}
            name="key_focus"
            rows={2}
            defaultValue={branch.key_focus.join(", ")}
            disabled={!canEdit}
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Logo">
            <select className={inputClass} name="logo_id" defaultValue={branch.logo_id ?? ""} disabled={!canEdit}>
              <option value="">No logo</option>
              {(media.data ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.alt_text ? `${asset.file_name} — ${asset.alt_text}` : asset.file_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Thumbnail">
            <select className={inputClass} name="thumbnail_id" defaultValue={branch.thumbnail_id ?? ""} disabled={!canEdit}>
              <option value="">No thumbnail</option>
              {(media.data ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.alt_text ? `${asset.file_name} — ${asset.alt_text}` : asset.file_name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {isSuper ? (
          <div className="grid gap-4 border-t border-line pt-5 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Category">
              <select className={inputClass} name="category_id" defaultValue={branch.category_id ?? ""}>
                <option value="">No category (draft only)</option>
                {(categories.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Entity type" hint="Label only. It never implies a destination.">
              <select className={inputClass} name="entity_type" defaultValue={branch.entity_type}>
                {BRANCH_ENTITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {BRANCH_ENTITY_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Destination">
              <select className={inputClass} name="destination_type" defaultValue={branch.destination_type}>
                {BRANCH_DESTINATIONS.map((destination) => (
                  <option key={destination} value={destination}>
                    {BRANCH_DESTINATION_LABELS[destination]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Internal route" hint="Must exist in routes_registry or use an override.">
              <input className={inputClass} name="internal_route" defaultValue={branch.internal_route ?? ""} />
            </Field>
            <Field label="External URL" hint="HTTPS only. Required when launch state is live.">
              <input className={inputClass} name="external_url" type="url" defaultValue={branch.external_url ?? ""} />
            </Field>
            <Field label="Launch state" hint="Launching soon publishes an honest disabled CTA with no link.">
              <select className={inputClass} name="launch_status" defaultValue={branch.launch_status}>
                {BRANCH_LAUNCH_STATUSES.map((state) => (
                  <option key={state} value={state}>
                    {BRANCH_LAUNCH_STATUS_LABELS[state]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Launch date" hint="Optional. Leave blank until the owner confirms a date.">
              <input className={inputClass} name="launch_date" type="date" defaultValue={branch.launch_date ?? ""} />
            </Field>
            <Field label="Launch behavior">
              <select className={inputClass} name="launch_behavior" defaultValue={branch.launch_behavior}>
                {BRANCH_LAUNCH_BEHAVIORS.map((behavior) => (
                  <option key={behavior} value={behavior}>
                    {behavior}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Display order">
              <input className={inputClass} name="display_order" type="number" defaultValue={branch.display_order} />
            </Field>
            <Field label="Status">
              <select className={inputClass} name="status" defaultValue={branch.status}>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="featured" defaultChecked={branch.featured} /> Featured
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="is_visible" defaultChecked={branch.is_visible} /> Visible
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="route_override" defaultChecked={branch.route_override} /> Route override
            </label>
            <Field label="Override reason" hint="Recorded in audit_log when an unregistered internal route is published.">
              <input className={inputClass} name="route_override_reason" defaultValue={branch.route_override_reason ?? ""} />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input
                type="checkbox"
                name="external_url_confirmed"
                defaultChecked={branch.external_url_confirmed}
              />{" "}
              Confirm unreachable URL
            </label>
            <Field
              label="External URL confirmation reason"
              hint="Required when publishing an external URL that has not passed the link check."
            >
              <input
                className={inputClass}
                name="external_url_confirmed_reason"
                defaultValue={branch.external_url_confirmed_reason ?? ""}
              />
            </Field>
          </div>
        ) : (
          <dl className="grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className={labelClass}>Category</dt>
              <dd className="mt-1 text-ink">
                {categories.data?.find((category) => category.id === branch.category_id)?.name ?? "Not assigned"}
              </dd>
            </div>
            <div>
              <dt className={labelClass}>Entity type</dt>
              <dd className="mt-1 text-ink">{BRANCH_ENTITY_LABELS[branch.entity_type]}</dd>
            </div>
            <div>
              <dt className={labelClass}>Destination</dt>
              <dd className="mt-1 text-ink">{BRANCH_DESTINATION_LABELS[branch.destination_type]}</dd>
            </div>
            <div>
              <dt className={labelClass}>Status</dt>
              <dd className="mt-2">
                <StatusBadge status={branch.status} />
              </dd>
            </div>
          </dl>
        )}

        {!isSuper && canEdit ? (
          <Field label="Status" hint="Content Admin may save drafts or submit for review.">
            <select className={inputClass} name="status" defaultValue={branch.status === "in_review" ? "in_review" : "draft"}>
              <option value="draft">draft</option>
              <option value="in_review">in_review</option>
            </select>
          </Field>
        ) : null}

        {canEdit ? (
          <button className={buttonClass} type="submit">
            Save branch
          </button>
        ) : null}
      </form>

      {branch.destination_type === "EXTERNAL" ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">External URL validation</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {branch.external_url_ok === true
              ? `Reachable · checked ${branch.external_url_checked_at ? new Date(branch.external_url_checked_at).toLocaleString() : "recently"}`
              : branch.external_url_ok === false
                ? "Unreachable on the last check. The public card still renders the stored URL."
                : "Not checked yet."}
          </p>
          {isSuper ? (
            <form action={validateBranchExternalUrl} className="mt-4">
              <input type="hidden" name="id" value={branch.id} />
              <button className={secondaryButtonClass} type="submit">
                Check external URL
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Branch media</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Logo and thumbnail come from the media library. Additional brand assets and gallery items are stored in
          branch_media.
        </p>
        <ul className="mt-3 divide-y divide-line text-sm">
          {(branchMedia.data ?? []).map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
              <span className="text-ink">{mediaNames.get(item.media_id) ?? item.media_id}</span>
              <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-ink-muted">
                <span>
                  {item.kind} · {item.display_order}
                </span>
                {canEdit ? (
                  <form action={removeBranchMedia}>
                    <input type="hidden" name="branch_id" value={branch.id} />
                    <input type="hidden" name="id" value={item.id} />
                    <button className="normal-case tracking-normal text-red-700 underline" type="submit">
                      Remove
                    </button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
          {(branchMedia.data ?? []).length === 0 ? <li className="py-2 text-ink-muted">No additional media.</li> : null}
        </ul>
        {canEdit ? (
          <form action={addBranchMedia} className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-[1fr_10rem_6rem_auto]">
            <input type="hidden" name="branch_id" value={branch.id} />
            <select className={inputClass} name="media_id" required>
              <option value="">Choose media…</option>
              {(media.data ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.alt_text ? `${asset.file_name} — ${asset.alt_text}` : asset.file_name}
                </option>
              ))}
            </select>
            <select className={inputClass} name="kind" defaultValue="gallery">
              <option value="gallery">gallery</option>
              <option value="brand_asset">brand_asset</option>
            </select>
            <input className={inputClass} name="display_order" type="number" defaultValue={0} aria-label="Display order" />
            <button className={secondaryButtonClass} type="submit">
              Add media
            </button>
          </form>
        ) : null}
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">SEO</h2>
        <form action={upsertBranchSeo} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="branch_id" value={branch.id} />
          <Field label="Title">
            <input className={inputClass} name="title" defaultValue={seo.data?.title ?? ""} disabled={!canEdit} />
          </Field>
          <Field label="Canonical path" hint="Usually the internal route, or the external URL for independent entities.">
            <input
              className={inputClass}
              name="canonical_path"
              defaultValue={seo.data?.canonical_path ?? branch.internal_route ?? branch.external_url ?? "/branches"}
              disabled={!canEdit}
            />
          </Field>
          <Field label="Description">
            <textarea
              className={inputClass}
              name="description"
              rows={3}
              defaultValue={seo.data?.description ?? ""}
              disabled={!canEdit}
            />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
            <input type="checkbox" name="noindex" defaultChecked={seo.data?.noindex ?? false} disabled={!canEdit} /> Noindex
          </label>
          {canEdit ? (
            <div>
              <button className={buttonClass} type="submit">
                Save SEO
              </button>
            </div>
          ) : null}
        </form>
      </section>
    </div>
  );
}

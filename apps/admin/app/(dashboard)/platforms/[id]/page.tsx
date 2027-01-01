import { Link } from "@/app/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { publicSiteBase } from "@/lib/public-site";
import {
  CONTENT_STATUSES,
  DESTINATION_TYPES,
  PLATFORM_TYPES,
  PLATFORM_TYPE_LABELS,
  RELATIONSHIP_LABELS,
} from "@/lib/constants";
import { addCapability, addComponent, updatePlatform, upsertSeo } from "../../../actions";
import { Field, Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../../ui";

export const metadata = { title: "Platform editor" };

export default async function PlatformEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, profile } = await requireAdmin();

  const [platformResult, categories, capabilities, components, seo, relationships, allPlatforms, media] =
    await Promise.all([
      supabase.from("platforms").select("*").eq("id", id).maybeSingle(),
      supabase.from("platform_categories").select("id, name").order("display_order"),
      supabase.from("platform_capabilities").select("*").eq("platform_id", id).order("display_order"),
      supabase.from("platform_components").select("*").eq("parent_platform_id", id).order("display_order"),
      supabase.from("seo_meta").select("*").eq("content_type", "platforms").eq("content_id", id).maybeSingle(),
      supabase
        .from("platform_relationships")
        .select("*")
        .or(`from_platform_id.eq.${id},to_platform_id.eq.${id}`)
        .order("display_order"),
      supabase.from("platforms").select("id, name, slug"),
      supabase.from("media_assets").select("id, file_name, alt_text").order("file_name"),
    ]);

  const platform = platformResult.data;
  if (!platform) notFound();

  const names = new Map((allPlatforms.data ?? []).map((row) => [row.id, row.name]));
  const isSuper = profile.role === "super_admin";
  const canEdit = profile.role !== "system_admin";
  const statusOptions = isSuper ? CONTENT_STATUSES : (["draft", "in_review"] as const);
  const categoryName = categories.data?.find((row) => row.id === platform.category_id)?.name ?? "Not assigned";
  const publicBase = publicSiteBase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">Platform profile</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{platform.name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-muted">{platform.slug}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={platform.status} />
          {platform.status === "published" ? (
            <a className={secondaryButtonClass} href={`${publicBase}/platforms/${platform.slug}`} target="_blank" rel="noreferrer">
              View public page
            </a>
          ) : null}
          <Link className={secondaryButtonClass} href="/platforms">
            Back to registry
          </Link>
        </div>
      </div>

      <Notice error={query.error} ok={query.ok} />

      {!canEdit ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin cannot edit platform content. This screen is read-only.
        </p>
      ) : null}

      <form action={updatePlatform} className="space-y-5 rounded-lg border border-line bg-white p-5">
        <input type="hidden" name="id" value={platform.id} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} name="name" defaultValue={platform.name} disabled={!canEdit} required />
          </Field>
          <Field label="Acronym">
            <input className={inputClass} name="acronym" defaultValue={platform.acronym ?? ""} disabled={!canEdit} />
          </Field>
          <Field label="Tagline">
            <input className={inputClass} name="tagline" defaultValue={platform.tagline ?? ""} disabled={!canEdit} />
          </Field>
          {isSuper || platform.status === "draft" || platform.status === "in_review" ? (
            <Field label="Status" hint={isSuper ? undefined : "Content Admin may submit for review only."}>
              <select className={inputClass} name="status" defaultValue={platform.status} disabled={!canEdit}>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <div>
              <span className={labelClass}>Status</span>
              <div className="mt-2">
                <StatusBadge status={platform.status} />
              </div>
              <p className="mt-1 text-xs text-ink-muted">Only a Super Admin may change this status.</p>
            </div>
          )}
        </div>

        <Field label="Short description">
          <textarea
            className={inputClass}
            name="short_description"
            rows={3}
            defaultValue={platform.short_description ?? ""}
            disabled={!canEdit}
          />
        </Field>
        <Field label="Long description" hint="Plain text. Blank lines become paragraphs on the public page.">
          <textarea
            className={inputClass}
            name="long_description"
            rows={10}
            defaultValue={platform.long_description ?? ""}
            disabled={!canEdit}
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Logo" hint="Media assets come from the media library. No image is required.">
            <select className={inputClass} name="logo_id" defaultValue={platform.logo_id ?? ""} disabled={!canEdit}>
              <option value="">No logo</option>
              {(media.data ?? []).map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.alt_text ? `${asset.file_name} — ${asset.alt_text}` : asset.file_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Thumbnail">
            <select className={inputClass} name="thumbnail_id" defaultValue={platform.thumbnail_id ?? ""} disabled={!canEdit}>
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
              <select className={inputClass} name="category_id" defaultValue={platform.category_id ?? ""}>
                <option value="">No category (draft only)</option>
                {(categories.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Platform type">
              <select className={inputClass} name="platform_type" defaultValue={platform.platform_type}>
                {PLATFORM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {PLATFORM_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Destination">
              <select className={inputClass} name="destination_type" defaultValue={platform.destination_type}>
                {DESTINATION_TYPES.map((destination) => (
                  <option key={destination} value={destination}>
                    {destination}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Route" hint="Required for internal_route destinations.">
              <input className={inputClass} name="route" defaultValue={platform.route ?? ""} />
            </Field>
            <Field label="External URL" hint="HTTPS only.">
              <input className={inputClass} name="external_url" type="url" defaultValue={platform.external_url ?? ""} />
            </Field>
            <Field label="Display order">
              <input className={inputClass} name="display_order" type="number" defaultValue={platform.display_order} />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="featured" defaultChecked={platform.featured} /> Featured
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
              <input type="checkbox" name="is_visible" defaultChecked={platform.is_visible} /> Visible
            </label>
          </div>
        ) : (
          <dl className="grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className={labelClass}>Category</dt>
              <dd className="mt-1 text-ink">{categoryName}</dd>
            </div>
            <div>
              <dt className={labelClass}>Platform type</dt>
              <dd className="mt-1 text-ink">{PLATFORM_TYPE_LABELS[platform.platform_type]}</dd>
            </div>
            <div>
              <dt className={labelClass}>Destination</dt>
              <dd className="mt-1 text-ink">{platform.destination_type}</dd>
            </div>
          </dl>
        )}

        {canEdit ? (
          <button className={buttonClass} type="submit">
            Save platform
          </button>
        ) : null}
      </form>

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">SEO</h2>
        <form action={upsertSeo} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="platform_id" value={platform.id} />
          <Field label="Title">
            <input className={inputClass} name="title" defaultValue={seo.data?.title ?? ""} disabled={!canEdit} />
          </Field>
          <Field label="Canonical path">
            <input
              className={inputClass}
              name="canonical_path"
              defaultValue={seo.data?.canonical_path ?? `/platforms/${platform.slug}`}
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

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Capabilities</h2>
          <ul className="mt-3 divide-y divide-line">
            {(capabilities.data ?? []).map((capability) => (
              <li key={capability.id} className="flex items-start justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium text-ink">{capability.label}</p>
                  {capability.description ? (
                    <p className="text-xs text-ink-muted">{capability.description}</p>
                  ) : null}
                </div>
                <StatusBadge status={capability.status} />
              </li>
            ))}
            {(capabilities.data ?? []).length === 0 ? (
              <li className="py-2 text-sm text-ink-muted">No capabilities yet.</li>
            ) : null}
          </ul>
          {canEdit ? (
            <form action={addCapability} className="mt-4 space-y-3 border-t border-line pt-4">
              <input type="hidden" name="platform_id" value={platform.id} />
              <Field label="Capability label">
                <input className={inputClass} name="label" required />
              </Field>
              <Field label="Description">
                <textarea className={inputClass} name="description" rows={2} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Order">
                  <input className={inputClass} name="display_order" type="number" defaultValue={0} />
                </Field>
                {isSuper ? (
                  <Field label="Status">
                    <select className={inputClass} name="status" defaultValue="draft">
                      {CONTENT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
              </div>
              <button className={buttonClass} type="submit">
                Add capability
              </button>
            </form>
          ) : null}
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">Sub-components</h2>
          <p className="mt-1 text-xs text-ink-muted">Components are not platforms. ModelForge and ModelGateway are rejected.</p>
          <ul className="mt-3 divide-y divide-line">
            {(components.data ?? []).map((component) => (
              <li key={component.id} className="flex items-start justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium text-ink">{component.name}</p>
                  {component.description ? <p className="text-xs text-ink-muted">{component.description}</p> : null}
                </div>
                <StatusBadge status={component.status} />
              </li>
            ))}
            {(components.data ?? []).length === 0 ? (
              <li className="py-2 text-sm text-ink-muted">No sub-components yet.</li>
            ) : null}
          </ul>
          {canEdit ? (
            <form action={addComponent} className="mt-4 space-y-3 border-t border-line pt-4">
              <input type="hidden" name="platform_id" value={platform.id} />
              <Field label="Component name">
                <input className={inputClass} name="name" required />
              </Field>
              <Field label="Description">
                <textarea className={inputClass} name="description" rows={2} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Order">
                  <input className={inputClass} name="display_order" type="number" defaultValue={0} />
                </Field>
                {isSuper ? (
                  <Field label="Status">
                    <select className={inputClass} name="status" defaultValue="draft">
                      {CONTENT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
              </div>
              <button className={buttonClass} type="submit">
                Add sub-component
              </button>
            </form>
          ) : null}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink">Relationships</h2>
          <Link className="text-sm font-semibold text-brand-deep" href="/relationships">
            Open relationship editor
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {(relationships.data ?? []).map((relationship) => (
            <li key={relationship.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>
                <strong className="text-ink">{names.get(relationship.from_platform_id) ?? "Unknown"}</strong>{" "}
                {relationship.label ?? RELATIONSHIP_LABELS[relationship.kind]}{" "}
                <strong className="text-ink">{names.get(relationship.to_platform_id) ?? "Unknown"}</strong>
              </span>
              <StatusBadge status={relationship.status} />
            </li>
          ))}
          {(relationships.data ?? []).length === 0 ? (
            <li className="py-2 text-sm text-ink-muted">No relationships yet.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

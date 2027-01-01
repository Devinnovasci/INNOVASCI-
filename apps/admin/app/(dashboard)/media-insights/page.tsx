import { toDateTimeLocalValue } from "@innovasci/db/datetime";
import { requireAdmin } from "@/lib/auth";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";
import {
  attachPressFile,
  createMediaAuthor,
  createMediaCategory,
  createMediaContent,
  createMediaRelation,
  decideMediaApproval,
  deleteMediaRelation,
  grantApprovalScope,
  publishMediaContent,
  publishPublicationPresentation,
  requestMediaApprovals,
  requestPublicationVerification,
  savePublicationPresentation,
  updateMediaAuthorStatus,
  updateMediaCategoryStatus,
  updateMediaContent,
  upsertCoverageDetails,
  upsertEventDetails,
} from "../../media-actions";

export const metadata = { title: "Media & Insights" };

const CONTENT_TYPES = [
  "news",
  "press_release",
  "insight",
  "blog",
  "media_coverage",
  "event",
  "platform_update",
  "pipeline_update",
  "press_resource",
  "media_asset",
] as const;

const RELATION_TYPES = ["platform", "branch", "department", "research_program", "research_project", "pipeline", "technology"] as const;

export default async function MediaAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const canEdit = profile.role !== "system_admin";
  const canManage = profile.role === "super_admin";

  const [
    contentResult,
    categoriesResult,
    authorsResult,
    matrixResult,
    approvalsResult,
    scopesResult,
    profilesResult,
    assetsResult,
    pressFilesResult,
    publicationsResult,
    presentationsResult,
    platformsResult,
    pipelinesResult,
    branchesResult,
    departmentsResult,
    programsResult,
    projectsResult,
    technologiesResult,
    researchersResult,
    relationsResult,
  ] = await Promise.all([
    supabase.from("content_items").select("*").order("updated_at", { ascending: false }).limit(100),
    supabase.from("content_categories").select("*").order("display_order"),
    supabase.from("authors").select("*").order("full_name"),
    supabase.from("approval_matrix").select("*").order("content_type"),
    supabase.from("publish_approvals").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("approval_scopes").select("*").order("scope"),
    supabase.from("profiles").select("id,full_name,role").order("full_name"),
    supabase.from("media_assets").select("id,file_name,bucket,path,status,is_public").order("file_name").limit(200),
    supabase.from("press_resource_files").select("*").order("display_order"),
    supabase.from("publications").select("id,title,slug,published_year").order("published_year", { ascending: false }).limit(100),
    supabase.from("publication_media_presentation").select("*"),
    supabase.from("platforms").select("id,name,slug").order("name"),
    supabase.from("pipelines").select("id,name,slug").order("name"),
    supabase.from("branches").select("id,name,slug").order("name"),
    supabase.from("departments").select("id,name,slug").order("name"),
    supabase.from("research_programs").select("id,name,slug").order("name"),
    supabase.from("research_projects").select("id,name,slug").order("name"),
    supabase.from("research_technologies").select("id,name,slug").order("name"),
    supabase.from("researchers").select("id,name,slug").order("name"),
    supabase.from("content_relations").select("*").order("target_type"),
  ]);

  const content = contentResult.data ?? [];
  const categories = categoriesResult.data ?? [];
  const authors = authorsResult.data ?? [];
  const approvals = approvalsResult.data ?? [];
  const presentations = presentationsResult.data ?? [];
  const assets = assetsResult.data ?? [];
  const pressFiles = pressFilesResult.data ?? [];
  const publications = publicationsResult.data ?? [];
  const relations = relationsResult.data ?? [];
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const relationTargets = [
    ...(platformsResult.data ?? []).map((row) => ({ ...row, type: "platform" })),
    ...(branchesResult.data ?? []).map((row) => ({ ...row, type: "branch" })),
    ...(departmentsResult.data ?? []).map((row) => ({ ...row, type: "department" })),
    ...(programsResult.data ?? []).map((row) => ({ ...row, type: "research_program" })),
    ...(projectsResult.data ?? []).map((row) => ({ ...row, type: "research_project" })),
    ...(pipelinesResult.data ?? []).map((row) => ({ ...row, type: "pipeline" })),
    ...(technologiesResult.data ?? []).map((row) => ({ ...row, type: "technology" })),
  ];
  const targetName = new Map(relationTargets.map((target) => [`${target.type}-${target.id}`, target.name]));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-deep">Media &amp; Insights Management System</p>
        <h1 className="text-2xl font-semibold text-ink">Media &amp; Insights</h1>
        <p className="max-w-3xl text-sm text-ink-muted">
          Governed content for the public Media &amp; Insights hub. Drafts are invisible publicly; publishing requires the approval matrix and a Super Admin. Publications stay canonical in the RMS; this system stores only the media-facing presentation.
        </p>
      </header>

      <Notice error={params.error} ok={params.ok} />

      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="text-lg font-semibold text-ink">Create content draft</h2>
        <form action={createMediaContent} className="mt-4 grid gap-4 md:grid-cols-2">
          <label className={labelClass}>Title<input name="title" required className={inputClass} /></label>
          <label className={labelClass}>Slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} /></label>
          <label className={labelClass}>Content type
            <select name="content_type" required className={inputClass}>
              {CONTENT_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}
            </select>
          </label>
          <label className={labelClass}>Category
            <select name="category_id" className={inputClass}>
              <option value="">No category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name} ({category.status})</option>)}
            </select>
          </label>
          <label className={`${labelClass} md:col-span-2`}>Excerpt<textarea name="excerpt" rows={2} className={inputClass} /></label>
          <label className={`${labelClass} md:col-span-2`}>Body JSON array
            <textarea name="body" rows={6} className={inputClass} placeholder='[{"type":"paragraph","text":"..."}]' />
          </label>
          <label className={labelClass}>Tags (comma separated)<input name="tags" className={inputClass} /></label>
          <label className={labelClass}>Scheduled for (Super Admin)<input type="datetime-local" name="scheduled_for" className={inputClass} /></label>
          <label className={labelClass}>SEO title<input name="seo_title" className={inputClass} /></label>
          <label className={labelClass}>SEO description<input name="seo_description" className={inputClass} /></label>
          <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" name="featured" /> Featured</label>
          <div className="md:col-span-2"><button className={buttonClass} type="submit">Create draft</button></div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Content items ({content.length})</h2>
        <ul className="space-y-3">
          {content.map((item) => {
            const itemApprovals = approvals.filter(
              (approval) => approval.content_type === "content_item" && approval.content_id === item.id,
            );
            const itemRelations = relations
              .filter((relation) => relation.content_item_id === item.id)
              .map((relation) => ({
                ...relation,
                name: targetName.get(`${relation.target_type}-${relation.target_id}`) ?? relation.target_id,
              }));
            return (
              <li key={item.id} className="rounded-lg border border-line bg-white">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                    <StatusBadge status={item.status} />
                    <span className="font-semibold text-ink">{item.title}</span>
                    <span className="text-xs text-ink-muted">{item.content_type} · {categoryById.get(item.category_id ?? "")?.name ?? "No category"}</span>
                    {item.featured ? <span className="rounded-full bg-brand-electric/10 px-2 py-0.5 text-xs font-semibold text-brand-deep">Featured</span> : null}
                  </summary>
                  <div className="space-y-6 border-t border-line p-4">
                    <form action={updateMediaContent} className="grid gap-4 md:grid-cols-2">
                      <input type="hidden" name="id" value={item.id} />
                      <label className={labelClass}>Title<input name="title" defaultValue={item.title} required className={inputClass} /></label>
                      <label className={labelClass}>Slug<input name="slug" defaultValue={item.slug} required className={inputClass} /></label>
                      <label className={labelClass}>Category
                        <select name="category_id" defaultValue={item.category_id ?? ""} className={inputClass}>
                          <option value="">No category</option>
                          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                        </select>
                      </label>
                      <label className={labelClass}>Status
                        <select name="status" defaultValue={item.status} className={inputClass} disabled={!canEdit}>
                          <option value="draft">draft</option>
                          <option value="in_review">in_review</option>
                          <option value="approved">approved</option>
                          <option value="archived">archived</option>
                        </select>
                      </label>
                      <label className={`${labelClass} md:col-span-2`}>Excerpt<textarea name="excerpt" rows={2} defaultValue={item.excerpt ?? ""} className={inputClass} /></label>
                      <label className={`${labelClass} md:col-span-2`}>Body JSON<textarea name="body" rows={8} defaultValue={JSON.stringify(item.body ?? [], null, 2)} className={inputClass} /></label>
                      <label className={labelClass}>Tags<input name="tags" defaultValue={(item.tags ?? []).join(", ")} className={inputClass} /></label>
                      <label className={labelClass}>Scheduled for<input type="datetime-local" name="scheduled_for" defaultValue={toDateTimeLocalValue(typeof item.scheduled_for === "string" ? item.scheduled_for : null)} className={inputClass} disabled={!canManage} /></label>
                      <label className={labelClass}>SEO title<input name="seo_title" defaultValue={item.seo_title ?? ""} className={inputClass} /></label>
                      <label className={labelClass}>SEO description<input name="seo_description" defaultValue={item.seo_description ?? ""} className={inputClass} /></label>
                      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" name="featured" defaultChecked={item.featured} /> Featured</label>
                      <div className="md:col-span-2 flex flex-wrap gap-3">
                        <button className={buttonClass} type="submit" disabled={!canEdit}>Save</button>
                      </div>
                    </form>

                    <div className="grid gap-4 md:grid-cols-2">
                      <form action={requestMediaApprovals} className="rounded-md border border-line p-4">
                        <input type="hidden" name="content_id" value={item.id} />
                        <input type="hidden" name="content_type" value={item.content_type} />
                        <p className="text-sm font-semibold text-ink">Request approvals</p>
                        <p className="mt-1 text-xs text-ink-muted">Creates the required sign-offs from the approval matrix.</p>
                        <button className={`${secondaryButtonClass} mt-3`} type="submit" disabled={!canEdit}>Request approvals</button>
                      </form>
                      <form action={publishMediaContent} className="rounded-md border border-line p-4">
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="content_type" value={item.content_type} />
                        <p className="text-sm font-semibold text-ink">Publish</p>
                        <p className="mt-1 text-xs text-ink-muted">Super Admin only. Publishing requires every approval in the matrix.</p>
                        <button className={`${buttonClass} mt-3`} type="submit" disabled={!canManage}>Publish</button>
                      </form>
                    </div>

                    {itemApprovals.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-ink">Approvals</p>
                        {itemApprovals.map((approval) => (
                          <div key={approval.id} className="flex flex-wrap items-center gap-3 rounded-md border border-line p-3 text-sm">
                            <StatusBadge status={approval.status} />
                            <span className="text-ink-muted">{approval.required_scope ?? approval.required_signoff_role ?? "role sign-off"}</span>
                            <form action={decideMediaApproval} className="flex flex-wrap items-center gap-2">
                              <input type="hidden" name="id" value={approval.id} />
                              <input type="hidden" name="required_scope" value={approval.required_scope ?? ""} />
                              <input type="hidden" name="required_role" value={approval.required_signoff_role ?? ""} />
                              <input name="notes" placeholder="Notes" className="rounded border border-line px-2 py-1 text-xs" />
                              <button name="decision" value="approved" className={secondaryButtonClass} type="submit" disabled={!canEdit}>Approve</button>
                              <button name="decision" value="rejected" className={secondaryButtonClass} type="submit" disabled={!canEdit}>Reject</button>
                            </form>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <form action={createMediaRelation} className="grid gap-3 rounded-md border border-line p-4 md:grid-cols-4">
                      <input type="hidden" name="content_item_id" value={item.id} />
                      <label className={labelClass}>Relation type
                        <select name="target_type" className={inputClass}>
                          {RELATION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </label>
                      <label className={`${labelClass} md:col-span-2`}>Target
                        <select name="target_id" className={inputClass}>
                          <option value="">Select target</option>
                          {relationTargets.map((target) => <option key={`${target.type}-${target.id}`} value={target.id}>{target.type}: {target.name}</option>)}
                        </select>
                      </label>
                      <div className="flex items-end"><button className={secondaryButtonClass} type="submit" disabled={!canEdit}>Add relation</button></div>
                    </form>
                    {itemRelations.length > 0 ? (
                      <ul className="space-y-2">
                        {itemRelations.map((relation) => (
                          <li key={relation.id} className="flex items-center gap-3 text-sm">
                            <span>{relation.target_type}: {relation.name}</span>
                            <form action={deleteMediaRelation}>
                              <input type="hidden" name="id" value={relation.id} />
                              <button className="text-xs font-semibold text-red-700" type="submit">Remove</button>
                            </form>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Event details</h2>
          <form action={upsertEventDetails} className="mt-4 grid gap-3">
            <label className={labelClass}>Event content item
              <select name="content_item_id" className={inputClass}>
                {content.filter((item) => item.content_type === "event").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className={labelClass}>Event type<input name="event_type" defaultValue="conference" className={inputClass} /></label>
            <label className={labelClass}>Start<input type="datetime-local" name="starts_at" required className={inputClass} /></label>
            <label className={labelClass}>End<input type="datetime-local" name="ends_at" className={inputClass} /></label>
            <label className={labelClass}>Timezone<input name="timezone" defaultValue="UTC" className={inputClass} /></label>
            <label className={labelClass}>Location<input name="location" className={inputClass} /></label>
            <label className={labelClass}>Organizer<input name="organizer" className={inputClass} /></label>
            <label className={labelClass}>Speakers JSON<input name="speakers" className={inputClass} placeholder='[{"name":"..."}]' /></label>
            <label className={labelClass}>Registration URL<input name="registration_url" className={inputClass} /></label>
            <label className={labelClass}>Recording URL<input name="recording_url" className={inputClass} /></label>
            <label className={labelClass}>Slides/resources URL<input name="slides_resources_url" className={inputClass} /></label>
            <label className={labelClass}>Status
              <select name="event_status" className={inputClass}>
                <option value="upcoming">upcoming</option><option value="live">live</option><option value="past">past</option><option value="cancelled">cancelled</option>
              </select>
            </label>
            <button className={buttonClass} type="submit" disabled={!canEdit}>Save event</button>
          </form>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Coverage details</h2>
          <form action={upsertCoverageDetails} className="mt-4 grid gap-3">
            <label className={labelClass}>Coverage content item
              <select name="content_item_id" className={inputClass}>
                {content.filter((item) => item.content_type === "media_coverage").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className={labelClass}>Source<input name="source" required className={inputClass} /></label>
            <label className={labelClass}>Publication name<input name="publication_name" required className={inputClass} /></label>
            <label className={labelClass}>Coverage type<input name="coverage_type" defaultValue="news" className={inputClass} /></label>
            <label className={labelClass}>External URL<input name="external_url" required type="url" className={inputClass} /></label>
            <label className={labelClass}>Related topic<input name="related_topic" className={inputClass} /></label>
            <label className={labelClass}>Summary<textarea name="summary" rows={3} className={inputClass} /></label>
            <button className={buttonClass} type="submit" disabled={!canEdit}>Save coverage</button>
          </form>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Authors</h2>
          <form action={createMediaAuthor} className="mt-4 grid gap-3">
            <label className={labelClass}>Full name<input name="full_name" required className={inputClass} /></label>
            <label className={labelClass}>Role title<input name="role_title" className={inputClass} /></label>
            <label className={labelClass}>Bio<textarea name="bio" rows={2} className={inputClass} /></label>
            <label className={labelClass}>Linked researcher
              <select name="researcher_id" className={inputClass}>
                <option value="">No linked researcher</option>
                {(researchersResult.data ?? []).map((researcher) => <option key={researcher.id} value={researcher.id}>{researcher.name}</option>)}
              </select>
            </label>
            <label className={labelClass}>Status
              <select name="status" className={inputClass}><option value="draft">draft</option><option value="published">published</option></select>
            </label>
            <button className={buttonClass} type="submit" disabled={!canEdit}>Create author</button>
          </form>
          <ul className="mt-4 divide-y divide-line text-sm">
            {authors.map((author) => (
              <li key={author.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{author.full_name}</span>
                <StatusBadge status={author.status} />
                <form action={updateMediaAuthorStatus} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={author.id} />
                  <select name="status" defaultValue={author.status} className="rounded border border-line px-2 py-1 text-xs">
                    <option value="draft">draft</option><option value="published">published</option><option value="archived">archived</option>
                  </select>
                  <button className="text-xs font-semibold text-brand-deep" type="submit" disabled={!canManage}>Save</button>
                </form>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Categories</h2>
          <form action={createMediaCategory} className="mt-4 grid gap-3">
            <label className={labelClass}>Name<input name="name" required className={inputClass} /></label>
            <label className={labelClass}>Slug<input name="slug" required className={inputClass} /></label>
            <label className={labelClass}>Content type<input name="content_type" className={inputClass} /></label>
            <label className={labelClass}>Description<textarea name="description" rows={2} className={inputClass} /></label>
            <label className={labelClass}>Display order<input name="display_order" type="number" defaultValue={0} className={inputClass} /></label>
            <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" name="show_in_menu" /> Show in menu</label>
            <label className={labelClass}>Status
              <select name="status" className={inputClass}><option value="draft">draft</option><option value="published">published</option></select>
            </label>
            <button className={buttonClass} type="submit" disabled={!canManage}>Create category</button>
          </form>
          <ul className="mt-4 divide-y divide-line text-sm">
            {categories.map((category) => (
              <li key={category.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{category.name} <span className="text-xs text-ink-muted">{category.content_type ?? "top-level"}</span></span>
                <StatusBadge status={category.status} />
                <form action={updateMediaCategoryStatus} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={category.id} />
                  <select name="status" defaultValue={category.status} className="rounded border border-line px-2 py-1 text-xs">
                    <option value="draft">draft</option><option value="published">published</option><option value="archived">archived</option>
                  </select>
                  <button className="text-xs font-semibold text-brand-deep" type="submit" disabled={!canManage}>Save</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Publication media presentations</h2>
          <p className="mt-1 text-xs text-ink-muted">Only the media-facing overlay is stored here. Title, authors, DOI and journal are read from the RMS.</p>
          <form action={savePublicationPresentation} className="mt-4 grid gap-3">
            <label className={labelClass}>Publication
              <select name="publication_id" className={inputClass}>
                {publications.map((publication) => <option key={publication.id} value={publication.id}>{publication.title} ({publication.published_year})</option>)}
              </select>
            </label>
            <label className={labelClass}>Media-facing summary<textarea name="media_facing_summary" rows={3} className={inputClass} /></label>
            <label className={labelClass}>Status
              <select name="status" className={inputClass}><option value="draft">draft</option><option value="in_review">in_review</option></select>
            </label>
            <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" name="featured" /> Featured</label>
            <button className={buttonClass} type="submit" disabled={!canEdit}>Save presentation</button>
          </form>
          <ul className="mt-4 space-y-2 text-sm">
            {presentations.map((presentation) => (
              <li key={presentation.id} className="rounded-md border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={presentation.status} />
                  <span className="text-ink-muted">{publications.find((publication) => publication.id === presentation.publication_id)?.title ?? presentation.publication_id}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <form action={requestPublicationVerification}>
                    <input type="hidden" name="presentation_id" value={presentation.id} />
                    <button className={secondaryButtonClass} type="submit" disabled={!canEdit}>Request metadata verification</button>
                  </form>
                  <form action={publishPublicationPresentation}>
                    <input type="hidden" name="id" value={presentation.id} />
                    <button className={buttonClass} type="submit" disabled={!canManage}>Publish</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Press &amp; design files</h2>
          <form action={attachPressFile} className="mt-4 grid gap-3">
            <label className={labelClass}>Content item
              <select name="content_item_id" className={inputClass}>
                {content.filter((item) => item.content_type === "press_resource" || item.content_type === "media_asset").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className={labelClass}>Media asset
              <select name="file_id" className={inputClass}>
                {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.file_name ?? asset.path}</option>)}
              </select>
            </label>
            <label className={labelClass}>Kit
              <select name="kit" className={inputClass}><option value="press">press</option><option value="design">design</option></select>
            </label>
            <label className={labelClass}>Group label<input name="group_label" className={inputClass} /></label>
            <label className={labelClass}>Display order<input name="display_order" type="number" defaultValue={0} className={inputClass} /></label>
            <button className={buttonClass} type="submit" disabled={!canEdit}>Attach file</button>
          </form>
          <p className="mt-4 text-xs text-ink-muted">{pressFiles.length} files attached.</p>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Approval scopes</h2>
          <form action={grantApprovalScope} className="mt-4 grid gap-3">
            <label className={labelClass}>User
              <select name="user_id" className={inputClass}>
                {(profilesResult.data ?? []).map((profile) => <option key={profile.id} value={profile.id}>{profile.full_name ?? profile.id}</option>)}
              </select>
            </label>
            <label className={labelClass}>Scope
              <select name="scope" className={inputClass}>
                <option value="editorial">editorial</option>
                <option value="executive_communications">executive_communications</option>
                <option value="scientific">scientific</option>
                <option value="metadata_verification">metadata_verification</option>
                <option value="external_source_verification">external_source_verification</option>
                <option value="event">event</option>
                <option value="brand">brand</option>
              </select>
            </label>
            <button className={buttonClass} type="submit" disabled={!canManage}>Grant scope</button>
          </form>
          <ul className="mt-4 space-y-1 text-sm">
            {(scopesResult.data ?? []).map((scope) => <li key={`${scope.user_id}-${scope.scope}`}>{scope.scope} → {scope.user_id}</li>)}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <h2 className="text-lg font-semibold text-ink">Approval matrix</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {(matrixResult.data ?? []).map((row) => (
              <li key={`${row.content_type}-${row.required_scope}`} className="rounded-md border border-line p-3">
                <p className="font-semibold text-ink">{row.content_type}</p>
                <p className="text-ink-muted">{row.required_scope}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

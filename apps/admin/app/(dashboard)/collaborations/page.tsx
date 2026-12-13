/* eslint-disable @typescript-eslint/no-explicit-any */
import { requireAdmin } from "@/lib/auth";
import { buttonClass, Field, inputClass, Notice, secondaryButtonClass, StatusBadge } from "../../ui";
import {
  approveForPublication,
  archivePartner,
  decideApplication,
  publishCaseStudy,
  publishCollaboration,
  publishPartner,
  publishProject,
  saveCaseStudy,
  saveCollaboration,
  saveCollaborationArea,
  saveCollaborationModel,
  savePartner,
  savePartnerType,
  saveProject,
  saveTimelineEvent,
  setDocumentScan,
  setDocumentVisibility,
  triageApplication,
  unpublishCaseStudy,
  unpublishCollaboration,
  unpublishPartner,
  unpublishProject,
  uploadPartnerDocument,
} from "../../collaboration-actions";

type LooseClient = { from: (table: string) => any };

export default async function AdminCollaborationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();
  const client = supabase as unknown as LooseClient;
  const [partners, types, models, areas, collaborations, projects, caseStudies, applications, documents, branches, platforms, research, pipelines] = await Promise.all([
    client.from("partners").select("*").order("name"),
    client.from("partner_types").select("*").order("display_order"),
    client.from("collaboration_models").select("*").order("display_order"),
    client.from("collaboration_areas").select("*").order("display_order"),
    client.from("collaborations").select("*").order("title"),
    client.from("collaboration_projects").select("*").order("title"),
    client.from("case_studies").select("*").order("title"),
    client.from("partnership_applications").select("*").order("created_at", { ascending: false }),
    client.from("partnership_documents").select("*").order("uploaded_at", { ascending: false }),
    client.from("branches").select("id, name").eq("status", "published").order("name"),
    client.from("platforms").select("id, name").eq("status", "published").order("name"),
    client.from("research_projects").select("id, name").eq("status", "published").order("name"),
    client.from("pipelines").select("id, name").eq("status", "published").order("name"),
  ]);
  const data = (result: { data?: any[] }) => result.data ?? [];
  const error = typeof params.error === "string" ? params.error : undefined;
  const ok = typeof params.ok === "string" ? params.ok : undefined;

  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl font-semibold">Collaborations Management System</h1><p className="mt-2 max-w-measure text-sm text-ink-muted">Partners, collaborations, projects, case studies, documents, applications and publication approvals. Public records require approval and publication.</p></div>
      <Notice error={error} ok={ok} />
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[["Partners", data(partners).length], ["Collaborations", data(collaborations).length], ["Projects", data(projects).length], ["Case studies", data(caseStudies).length], ["Applications", data(applications).length]].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-line bg-white p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</dt><dd className="mt-1 text-2xl font-semibold">{value}</dd></div>)}
      </dl>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Partner types, collaboration models and areas</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-3">
          <form action={savePartnerType} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save partner type</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} rows={2} /></Field>
            <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
            <button className={buttonClass} type="submit">Save partner type</button>
            <ul className="text-xs text-ink-muted">{data(types).map((row) => <li key={row.id}>{row.name} · {row.slug}</li>)}</ul>
          </form>
          <form action={saveCollaborationModel} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save collaboration model</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} rows={2} /></Field>
            <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
            <button className={buttonClass} type="submit">Save collaboration model</button>
            <ul className="text-xs text-ink-muted">{data(models).map((row) => <li key={row.id}>{row.name} · {row.slug}</li>)}</ul>
          </form>
          <form action={saveCollaborationArea} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save collaboration area</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Name"><input name="name" className={inputClass} required /></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} rows={2} /></Field>
            <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
            <button className={buttonClass} type="submit">Save collaboration area</button>
            <ul className="text-xs text-ink-muted">{data(areas).map((row) => <li key={row.id}>{row.name} · {row.slug}</li>)}</ul>
          </form>
        </div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5" open>
        <summary className="cursor-pointer text-lg font-semibold">Partners</summary>
        <form action={savePartner} className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
          <Field label="Name"><input name="name" className={inputClass} required /></Field>
          <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
          <Field label="Acronym"><input name="acronym" className={inputClass} /></Field>
          <Field label="Partner type"><select name="partner_type_id" className={inputClass} required>{data(types).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
          <Field label="Partner status"><select name="partner_status" className={inputClass}>{["prospect", "under_discussion", "negotiation", "active", "completed", "inactive"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Visibility"><select name="visibility" className={inputClass}>{["internal_only", "unlisted", "public", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Destination"><select name="destination_type" className={inputClass}><option>internal</option><option>external</option></select></Field>
          <Field label="Country"><input name="country" className={inputClass} /></Field>
          <Field label="Website"><input name="website" className={inputClass} placeholder="https://" /></Field>
          <Field label="Short description"><textarea name="short_description" className={inputClass} rows={2} /></Field>
          <Field label="Long description JSON"><textarea name="long_description" className={inputClass} rows={3} defaultValue="null" /></Field>
          <Field label="SEO title"><input name="seo_title" className={inputClass} /></Field>
          <Field label="SEO description"><textarea name="seo_description" className={inputClass} rows={2} /></Field>
          <Field label="Display order"><input name="display_order" type="number" className={inputClass} defaultValue={0} /></Field>
          <Field label="Content status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="relationship_verified" /> Relationship verified</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="disclosure_approved" /> Disclosure approved</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="description_accurate" /> Description accurate</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" /> Featured</label>
          <div className="md:col-span-2 xl:col-span-3"><button className={buttonClass} type="submit">Save partner</button></div>
        </form>
        <table className="mt-5 min-w-full text-left text-sm"><thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2">Partner</th><th className="px-3 py-2">Visibility</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Actions</th></tr></thead><tbody className="divide-y divide-line">{data(partners).map((partner) => <tr key={partner.id}><td className="px-3 py-2"><strong>{partner.name}</strong><span className="block text-xs text-ink-muted">{partner.slug}</span></td><td className="px-3 py-2">{partner.visibility}</td><td className="px-3 py-2"><StatusBadge status={partner.status} /></td><td className="px-3 py-2"><div className="flex flex-wrap gap-2"><form action={approveForPublication}><input type="hidden" name="content_type" value="partner" /><input type="hidden" name="content_id" value={partner.id} /><button className={secondaryButtonClass} type="submit">Approve</button></form>{partner.status !== "published" ? <form action={publishPartner}><input type="hidden" name="id" value={partner.id} /><button className={secondaryButtonClass} type="submit">Publish</button></form> : <form action={unpublishPartner}><input type="hidden" name="id" value={partner.id} /><button className={secondaryButtonClass} type="submit">Unpublish</button></form>}<form action={archivePartner}><input type="hidden" name="id" value={partner.id} /><button className={secondaryButtonClass} type="submit">Archive</button></form></div></td></tr>)}</tbody></table>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Collaborations, projects and case studies</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <form action={saveCollaboration} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save collaboration</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Title"><input name="title" className={inputClass} required /></Field>
            <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
            <Field label="Partner"><select name="partner_id" className={inputClass} required>{data(partners).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Model"><select name="collaboration_model_id" className={inputClass} required>{data(models).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Area"><select name="collaboration_area_id" className={inputClass}><option value="">None</option>{data(areas).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Objective"><textarea name="objective" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} /></Field>
            <Field label="Research project"><select name="related_research_id" className={inputClass}><option value="">None</option>{data(research).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Pipeline"><select name="related_pipeline_id" className={inputClass}><option value="">None</option>{data(pipelines).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Collaboration status"><select name="collaboration_status" className={inputClass}>{["proposed", "active", "on_hold", "completed", "cancelled", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Start date"><input name="start_date" type="date" className={inputClass} /></Field>
            <Field label="End date"><input name="end_date" type="date" className={inputClass} /></Field>
            <Field label="Visibility"><select name="visibility" className={inputClass}>{["internal_only", "unlisted", "public", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Content status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" /> Featured</label>
            <button className={buttonClass} type="submit">Save collaboration</button>
          </form>
          <div className="space-y-6">
            <form action={saveProject} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save project</h3>
              <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
              <Field label="Collaboration"><select name="collaboration_id" className={inputClass} required>{data(collaborations).map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
              <Field label="Title"><input name="title" className={inputClass} required /></Field>
              <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
              <Field label="Objective"><textarea name="objective" className={inputClass} /></Field>
              <Field label="Area"><select name="scientific_domain_id" className={inputClass}><option value="">None</option>{data(areas).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <Field label="Model"><select name="collaboration_model_id" className={inputClass}><option value="">Inherit</option>{data(models).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <Field label="Branch"><select name="related_branch_id" className={inputClass}><option value="">None</option>{data(branches).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <Field label="Platform"><select name="related_platform_id" className={inputClass}><option value="">None</option>{data(platforms).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <Field label="Start date"><input name="start_date" type="date" className={inputClass} /></Field>
              <Field label="Project status"><select name="project_status" className={inputClass}>{["upcoming", "active", "completed", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <Field label="Outputs JSON"><textarea name="outputs" className={inputClass} defaultValue="null" /></Field>
              <Field label="Visibility"><select name="visibility" className={inputClass}>{["internal_only", "unlisted", "public", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <Field label="Content status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Save project</button>
            </form>
            <form action={saveCaseStudy} className="grid gap-3 rounded-md border border-line p-4">
              <h3 className="font-semibold">Save case study</h3>
              <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
              <Field label="Partner"><select name="partner_id" className={inputClass} required>{data(partners).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
              <Field label="Collaboration"><select name="collaboration_id" className={inputClass}><option value="">None</option>{data(collaborations).map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
              <Field label="Title"><input name="title" className={inputClass} required /></Field>
              <Field label="Slug"><input name="slug" className={inputClass} required /></Field>
              <Field label="Challenge JSON"><textarea name="challenge" className={inputClass} defaultValue="null" /></Field>
              <Field label="Collaboration JSON"><textarea name="collaboration" className={inputClass} defaultValue="null" /></Field>
              <Field label="Approach JSON"><textarea name="approach" className={inputClass} defaultValue="null" /></Field>
              <Field label="Technology & Science JSON"><textarea name="technology_science" className={inputClass} defaultValue="null" /></Field>
              <Field label="Outcome JSON"><textarea name="outcome" className={inputClass} defaultValue="null" /></Field>
              <Field label="Impact JSON"><textarea name="impact" className={inputClass} defaultValue="null" /></Field>
              <Field label="SEO title"><input name="seo_title" className={inputClass} /></Field>
              <Field label="SEO description"><textarea name="seo_description" className={inputClass} /></Field>
              <Field label="Visibility"><select name="visibility" className={inputClass}>{["internal_only", "unlisted", "public", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <Field label="Content status"><select name="status" className={inputClass}>{["draft", "in_review", "approved", "published", "archived"].map((item) => <option key={item}>{item}</option>)}</select></Field>
              <button className={buttonClass} type="submit">Save case study</button>
            </form>
          </div>
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <div><h3 className="font-semibold">Collaborations</h3><ul className="mt-2 space-y-2 text-sm">{data(collaborations).map((row) => <li key={row.id} className="rounded-md border border-line p-2"><strong>{row.title}</strong> <StatusBadge status={row.status} /><div className="mt-2 flex flex-wrap gap-2"><form action={approveForPublication}><input type="hidden" name="content_type" value="collaboration" /><input type="hidden" name="content_id" value={row.id} /><button className={secondaryButtonClass} type="submit">Approve</button></form>{row.status !== "published" ? <form action={publishCollaboration}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Publish</button></form> : <form action={unpublishCollaboration}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Unpublish</button></form>}</div></li>)}</ul></div>
          <div><h3 className="font-semibold">Projects</h3><ul className="mt-2 space-y-2 text-sm">{data(projects).map((row) => <li key={row.id} className="rounded-md border border-line p-2"><strong>{row.title}</strong> <StatusBadge status={row.status} /><div className="mt-2 flex flex-wrap gap-2"><form action={approveForPublication}><input type="hidden" name="content_type" value="collaboration_project" /><input type="hidden" name="content_id" value={row.id} /><button className={secondaryButtonClass} type="submit">Approve</button></form>{row.status !== "published" ? <form action={publishProject}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Publish</button></form> : <form action={unpublishProject}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Unpublish</button></form>}</div></li>)}</ul></div>
          <div><h3 className="font-semibold">Case studies</h3><ul className="mt-2 space-y-2 text-sm">{data(caseStudies).map((row) => <li key={row.id} className="rounded-md border border-line p-2"><strong>{row.title}</strong> <StatusBadge status={row.status} /><div className="mt-2 flex flex-wrap gap-2"><form action={approveForPublication}><input type="hidden" name="content_type" value="case_study" /><input type="hidden" name="content_id" value={row.id} /><button className={secondaryButtonClass} type="submit">Approve</button></form>{row.status !== "published" ? <form action={publishCaseStudy}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Publish</button></form> : <form action={unpublishCaseStudy}><input type="hidden" name="id" value={row.id} /><button className={secondaryButtonClass} type="submit">Unpublish</button></form>}</div></li>)}</ul></div>
        </div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Timeline and documents</summary>
        <div className="mt-5 grid gap-6 xl:grid-cols-2">
          <form action={saveTimelineEvent} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Save timeline event</h3>
            <Field label="Record ID (blank = create)"><input name="id" className={inputClass} /></Field>
            <Field label="Partner"><select name="partner_id" className={inputClass} required>{data(partners).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Collaboration"><select name="collaboration_id" className={inputClass}><option value="">None</option>{data(collaborations).map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
            <Field label="Event type"><select name="event_type" className={inputClass}>{["initial_engagement", "collaboration_agreement", "joint_research", "technology_integration", "scientific_or_commercial_outcome"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Event date"><input name="event_date" type="date" className={inputClass} required /></Field>
            <Field label="Description"><textarea name="description" className={inputClass} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_public" /> Public (Super Admin only)</label>
            <button className={buttonClass} type="submit">Save timeline event</button>
          </form>
          <form action={uploadPartnerDocument} className="grid gap-3 rounded-md border border-line p-4">
            <h3 className="font-semibold">Upload document</h3>
            <Field label="Partner"><select name="partner_id" className={inputClass}><option value="">None</option>{data(partners).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="Collaboration"><select name="collaboration_id" className={inputClass}><option value="">None</option>{data(collaborations).map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
            <Field label="Document type"><select name="document_type" className={inputClass}>{["partnership_agreement", "mou", "collaboration_agreement", "nda", "project_document", "publication", "public_announcement"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Title"><input name="title" className={inputClass} /></Field>
            <Field label="File"><input name="file" type="file" className={inputClass} required /></Field>
            <button className={buttonClass} type="submit">Upload internal document</button>
          </form>
        </div>
        <div className="mt-5 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2">Document</th><th className="px-3 py-2">Visibility</th><th className="px-3 py-2">Scan</th><th className="px-3 py-2">Actions</th></tr></thead><tbody className="divide-y divide-line">{data(documents).map((document) => <tr key={document.id}><td className="px-3 py-2">{document.title}</td><td className="px-3 py-2">{document.visibility}</td><td className="px-3 py-2">{document.scan_status}</td><td className="px-3 py-2"><div className="flex flex-wrap gap-2"><form action={setDocumentScan}><input type="hidden" name="id" value={document.id} /><select name="scan_status" className={inputClass}><option>pending</option><option>clean</option><option>infected</option><option>failed</option></select><button className={secondaryButtonClass} type="submit">Set scan</button></form><form action={setDocumentVisibility}><input type="hidden" name="id" value={document.id} /><select name="visibility" className={inputClass}><option>internal_only</option><option>unlisted</option><option>public</option></select><button className={secondaryButtonClass} type="submit">Set visibility</button></form></div></td></tr>)}</tbody></table></div>
      </details>

      <details className="rounded-lg border border-line bg-white p-5">
        <summary className="cursor-pointer text-lg font-semibold">Applications</summary>
        <ul className="mt-4 space-y-3">{data(applications).map((application) => <li key={application.id} className="rounded-md border border-line p-3 text-sm"><p className="font-semibold">{application.reference} · {application.organization}</p><p className="text-ink-muted">{application.contact_name} · {application.email}</p><p className="mt-1 text-ink-muted">{application.proposed_collaboration}</p><p className="mt-1">Workflow: {application.workflow_status}</p><div className="mt-3 grid gap-3 md:grid-cols-2"><form action={triageApplication} className="flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={application.id} /><select name="workflow_status" className={inputClass}><option>admin_review</option><option>qualification</option></select><input name="internal_notes" className={inputClass} placeholder="Internal notes" /><button className={secondaryButtonClass} type="submit">Triage</button></form><form action={decideApplication} className="flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={application.id} /><select name="workflow_status" className={inputClass}>{["internal_routing", "team_review", "discussion", "approved", "declined", "on_hold"].map((item) => <option key={item}>{item}</option>)}</select><select name="resulting_partner_id" className={inputClass}><option value="">No partner</option>{data(partners).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select><input name="internal_notes" className={inputClass} placeholder="Decision notes" /><button className={secondaryButtonClass} type="submit">Decide</button></form></div></li>)}</ul>
      </details>
    </div>
  );
}

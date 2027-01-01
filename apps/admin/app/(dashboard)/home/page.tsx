/* eslint-disable @typescript-eslint/no-explicit-any */

import { Link } from "@/app/link";
import { requireAdmin } from "@/lib/auth";
import { publicSiteBase } from "@/lib/public-site";
import {
  deleteFeaturedItem,
  deleteFooterGroup,
  deleteFooterLink,
  restoreHomeRevision,
  saveFeaturedItem,
  saveFooterGroup,
  saveFooterLink,
  saveHomeSection,
  saveHomeTeaser,
  saveMetricSource,
  saveNavVisibility,
} from "../../home-actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Home" };

type Row = Record<string, any>;

const SECTION_ORDER = [
  "hero", "about_teaser", "ecosystem", "platforms_teaser", "pipelines_teaser",
  "branches_teaser", "research_teaser", "benchmarks_teaser", "media_teaser",
  "collaborations_teaser", "investors_teaser", "careers_teaser", "contact_cta",
];

const FEATURED_TYPES = [
  "research_project", "publication", "benchmark", "media_item", "collaboration", "program",
];

function statusOptions(role: string): string[] {
  return role === "super_admin"
    ? ["draft", "in_review", "approved", "published", "archived"]
    : ["draft", "in_review"];
}

function SectionForm({ section, role }: { section: Row; role: string }) {
  return (
    <details className="rounded-lg border border-line bg-white p-5">
      <summary className="cursor-pointer font-semibold text-ink">
        {section.position}. {section.type}
        <span className="ml-2"><StatusBadge status={String(section.status)} /></span>
      </summary>
      <form action={saveHomeSection} className="mt-4 space-y-3">
        <input type="hidden" name="id" value={String(section.id)} />
        <label className="block">
          <span className={labelClass}>Section data (JSON)</span>
          <textarea
            className={`${inputClass} font-mono`}
            name="data"
            rows={10}
            defaultValue={JSON.stringify(section.data ?? {}, null, 2)}
            disabled={role === "system_admin"}
          />
        </label>
        <label className="block max-w-xs">
          <span className={labelClass}>Status</span>
          <select className={inputClass} name="status" defaultValue={String(section.status ?? "draft")} disabled={role === "system_admin"}>
            {statusOptions(role).map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        {role !== "system_admin" ? <button className={buttonClass} type="submit">Save section</button> : null}
      </form>
    </details>
  );
}

export default async function HomeAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const client = supabase as unknown as { from: (table: string) => any; rpc: (fn: string, args?: any) => any };
  const canEdit = profile.role !== "system_admin";
  const isSuper = profile.role === "super_admin";
  const publicBase = publicSiteBase();

  const [pageResult, sectionsResult, teasersResult, groupsResult, linksResult, featuredResult, metricsResult, revisionsResult, navResult] = await Promise.all([
    client.from("pages").select("*").eq("slug", "home").maybeSingle(),
    client.from("page_sections").select("*").order("position"),
    client.from("home_teasers").select("*").order("section_type"),
    client.from("footer_groups").select("*").order("position"),
    client.from("footer_links").select("*").order("group_id").order("position"),
    client.from("home_featured_items").select("*").order("position"),
    client.from("home_metric_sources").select("*").order("key"),
    client.from("content_revisions").select("id,content_type,content_id,change_kind,created_at,snapshot").in("content_type", ["home_teasers", "footer_groups", "footer_links"]).order("created_at", { ascending: false }).limit(20),
    client.from("nav_items").select("*").order("position"),
  ]);

  const page = pageResult.data as Row | null;
  const sections = ((sectionsResult.data ?? []) as Row[])
    .filter((row) => row.page_id === page?.id)
    .sort((left, right) => SECTION_ORDER.indexOf(String(left.type)) - SECTION_ORDER.indexOf(String(right.type)));
  const teasers = (teasersResult.data ?? []) as Row[];
  const groups = (groupsResult.data ?? []) as Row[];
  const links = (linksResult.data ?? []) as Row[];
  const featured = (featuredResult.data ?? []) as Row[];
  const metrics = (metricsResult.data ?? []) as Row[];
  const revisions = (revisionsResult.data ?? []) as Row[];
  const navItems = (navResult.data ?? []) as Row[];
  const linksByGroup = new Map<string, Row[]>();
  for (const link of links) {
    const list = linksByGroup.get(String(link.group_id)) ?? [];
    list.push(link);
    linksByGroup.set(String(link.group_id), list);
  }

  const health = await Promise.all(metrics.map(async (metric) => {
    const { error } = await client.rpc(String(metric.rpc_name), metric.key === "latest_announcement" ? undefined : { p_limit: 1 });
    return { key: String(metric.key), rpc: String(metric.rpc_name), ok: !error, message: error?.message ?? "OK" };
  }));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Home Management System</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Locked 13-section sequence, teaser copy, footer, featured pointers, metric sources and revisions.
          Content Admin drafts; Super Admin publishes; System Admin is read-only for copy.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={`${publicBase}/`} className={secondaryButtonClass} target="_blank" rel="noreferrer">Open public Home</a>
          <Link href="/revisions" className={secondaryButtonClass}>All revisions</Link>
        </div>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {!canEdit ? (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin can inspect RPC health but cannot edit Home copy, teasers, footer or featured items.
        </p>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Navigation</h2>
          <p className="mt-1 text-sm text-ink-muted">The twelve labels, routes and positions are locked. Only a Super Admin may hide an item.</p>
        </div>
        <ul className="grid gap-2 rounded-lg border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          {navItems.map((item) => (
            <li key={String(item.id)}>
              <form action={saveNavVisibility} className="flex items-center gap-2 text-sm">
                <input type="hidden" name="id" value={String(item.id)} />
                <input type="checkbox" name="is_visible" defaultChecked={Boolean(item.is_visible)} disabled={!isSuper} />
                <span className="font-mono text-xs text-ink-muted">{item.position}.</span>
                <span>{item.label}</span>
                <span className="text-xs text-ink-muted">{item.route}</span>
                {isSuper ? <button className="ml-auto text-xs font-semibold text-brand-deep" type="submit">Save</button> : null}
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Home Sections</h2>
          <p className="mt-1 text-sm text-ink-muted">The 13 positions are locked. Section copy is stored in page_sections.data.</p>
        </div>
        {sections.length === 0 ? <p className="text-sm text-ink-muted">No Home sections found. Re-run migration 0819_home.sql.</p> : null}
        {sections.map((section) => <SectionForm key={String(section.id)} section={section} role={profile.role} />)}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Teasers</h2>
          <p className="mt-1 text-sm text-ink-muted">Headline and CTA overrides only. Published teasers replace section scaffolding copy.</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {teasers.map((teaser) => (
            <form key={String(teaser.id)} action={saveHomeTeaser} className="rounded-lg border border-line bg-white p-5">
              <input type="hidden" name="id" value={String(teaser.id)} />
              <input type="hidden" name="section_type" value={String(teaser.section_type)} />
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-ink">{teaser.section_type}</h3>
                <StatusBadge status={String(teaser.status)} />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label><span className={labelClass}>Headline</span><input className={inputClass} name="headline" defaultValue={teaser.headline ?? ""} disabled={!canEdit} /></label>
                <label><span className={labelClass}>Subheadline</span><input className={inputClass} name="subheadline" defaultValue={teaser.subheadline ?? ""} disabled={!canEdit} /></label>
                <label><span className={labelClass}>CTA label</span><input className={inputClass} name="cta_label" defaultValue={teaser.cta_label ?? ""} disabled={!canEdit} /></label>
                <label><span className={labelClass}>CTA route</span><input className={inputClass} name="cta_route" defaultValue={teaser.cta_route ?? ""} disabled={!canEdit} /></label>
                <label><span className={labelClass}>Item limit</span><input className={inputClass} type="number" min={1} max={6} name="item_limit" defaultValue={teaser.item_limit ?? 3} disabled={!canEdit} /></label>
                <label>
                  <span className={labelClass}>Selection</span>
                  <select className={inputClass} name="selection_mode" defaultValue={teaser.selection_mode ?? "latest"} disabled={!canEdit}>
                    {["latest", "featured", "manual"].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
                  </select>
                </label>
                <label>
                  <span className={labelClass}>Status</span>
                  <select className={inputClass} name="status" defaultValue={teaser.status ?? "draft"} disabled={!canEdit}>
                    {statusOptions(profile.role).map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
              </div>
              {canEdit ? <button className={`${buttonClass} mt-4`} type="submit">Save teaser</button> : null}
            </form>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Footer</h2>
          <p className="mt-1 text-sm text-ink-muted">Footer groups and links are database-driven. Reorder with the position field.</p>
        </div>
        {canEdit ? (
          <form action={saveFooterGroup} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4">
            <label><span className={labelClass}>New group title</span><input className={inputClass} name="title" required /></label>
            <label><span className={labelClass}>Position</span><input className={inputClass} type="number" name="position" defaultValue={groups.length + 1} /></label>
            <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked /> Visible</label>
            <label><span className={labelClass}>Status</span><select className={inputClass} name="status" defaultValue="draft">{statusOptions(profile.role).map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
            <button className={buttonClass} type="submit">Create group</button>
          </form>
        ) : null}
        {groups.length === 0 ? <p className="text-sm text-ink-muted">No footer groups yet. The public footer falls back to platform categories and the locked nav.</p> : null}
        {groups.map((group) => (
          <div key={String(group.id)} className="rounded-lg border border-line bg-white p-5">
            <form action={saveFooterGroup} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={String(group.id)} />
              <label><span className={labelClass}>Title</span><input className={inputClass} name="title" defaultValue={group.title} disabled={!canEdit} /></label>
              <label><span className={labelClass}>Position</span><input className={inputClass} type="number" name="position" defaultValue={group.position} disabled={!canEdit} /></label>
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked={Boolean(group.is_visible)} disabled={!canEdit} /> Visible</label>
              <label><span className={labelClass}>Status</span><select className={inputClass} name="status" defaultValue={group.status} disabled={!canEdit}>{statusOptions(profile.role).map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
              {canEdit ? <button className={buttonClass} type="submit">Save group</button> : null}
            </form>
            {isSuper ? (
              <form action={deleteFooterGroup} className="mt-2">
                <input type="hidden" name="id" value={String(group.id)} />
                <button className={secondaryButtonClass} type="submit">Delete group</button>
              </form>
            ) : null}
            <ul className="mt-4 space-y-3 border-t border-line pt-4">
              {(linksByGroup.get(String(group.id)) ?? []).map((link) => (
                <li key={String(link.id)} className="rounded-md border border-line p-3">
                  <form action={saveFooterLink} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={String(link.id)} />
                    <input type="hidden" name="group_id" value={String(group.id)} />
                    <label><span className={labelClass}>Label</span><input className={inputClass} name="label" defaultValue={link.label} disabled={!canEdit} /></label>
                    <label><span className={labelClass}>Route</span><input className={inputClass} name="route" defaultValue={link.route ?? ""} disabled={!canEdit} /></label>
                    <label><span className={labelClass}>Ref table</span><select className={inputClass} name="ref_table" defaultValue={link.ref_table ?? ""} disabled={!canEdit}><option value="">—</option>{["platforms", "branches", "pipelines"].map((table) => <option key={table} value={table}>{table}</option>)}</select></label>
                    <label><span className={labelClass}>Ref id</span><input className={inputClass} name="ref_id" defaultValue={link.ref_id ?? ""} disabled={!canEdit} /></label>
                    <label><span className={labelClass}>Position</span><input className={inputClass} type="number" name="position" defaultValue={link.position} disabled={!canEdit} /></label>
                    <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked={Boolean(link.is_visible)} disabled={!canEdit} /> Visible</label>
                    {canEdit ? <button className={buttonClass} type="submit">Save link</button> : null}
                  </form>
                  {isSuper ? (
                    <form action={deleteFooterLink} className="mt-2">
                      <input type="hidden" name="id" value={String(link.id)} />
                      <button className={secondaryButtonClass} type="submit">Delete link</button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
            {canEdit ? (
              <form action={saveFooterLink} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <input type="hidden" name="group_id" value={String(group.id)} />
                <label><span className={labelClass}>New link label</span><input className={inputClass} name="label" required /></label>
                <label><span className={labelClass}>Route</span><input className={inputClass} name="route" /></label>
                <label><span className={labelClass}>Ref table</span><select className={inputClass} name="ref_table" defaultValue=""><option value="">—</option>{["platforms", "branches", "pipelines"].map((table) => <option key={table} value={table}>{table}</option>)}</select></label>
                <label><span className={labelClass}>Ref id</span><input className={inputClass} name="ref_id" /></label>
                <label><span className={labelClass}>Position</span><input className={inputClass} type="number" name="position" defaultValue={(linksByGroup.get(String(group.id))?.length ?? 0) + 1} /></label>
                <button className={buttonClass} type="submit">Add link</button>
              </form>
            ) : null}
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Featured Picker</h2>
          <p className="mt-1 text-sm text-ink-muted">Manual pointers are validated against published rows at write time.</p>
        </div>
        {canEdit ? (
          <form action={saveFeaturedItem} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4">
            <label><span className={labelClass}>Teaser</span><select className={inputClass} name="teaser_id" required>{teasers.map((teaser) => <option key={String(teaser.id)} value={String(teaser.id)}>{teaser.section_type}</option>)}</select></label>
            <label><span className={labelClass}>Content type</span><select className={inputClass} name="content_type" required>{FEATURED_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
            <label><span className={labelClass}>Content id</span><input className={inputClass} name="content_id" required /></label>
            <label><span className={labelClass}>Position</span><input className={inputClass} type="number" name="position" defaultValue={featured.length + 1} /></label>
            <button className={buttonClass} type="submit">Add featured item</button>
          </form>
        ) : null}
        <ul className="space-y-2">
          {featured.map((item) => (
            <li key={String(item.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white p-3 text-sm">
              <span>{teasers.find((teaser) => String(teaser.id) === String(item.teaser_id))?.section_type ?? item.teaser_id} · {item.content_type} · {item.content_id} · position {item.position}</span>
              {canEdit ? (
                <form action={deleteFeaturedItem}>
                  <input type="hidden" name="id" value={String(item.id)} />
                  <button className={secondaryButtonClass} type="submit">Remove</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Metric Sources &amp; RPC health</h2>
          <p className="mt-1 text-sm text-ink-muted">Only Super Admin may edit. System Admin sees last-call health.</p>
        </div>
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-muted text-xs uppercase tracking-wide text-ink-muted">
              <tr><th className="px-4 py-3">Key</th><th className="px-4 py-3">RPC</th><th className="px-4 py-3">Enabled</th><th className="px-4 py-3">Health</th></tr>
            </thead>
            <tbody>
              {metrics.map((metric) => {
                const call = health.find((item) => item.key === metric.key);
                return (
                  <tr key={String(metric.key)} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-mono text-xs">{metric.key}</td>
                    <td className="px-4 py-3">
                      <form action={saveMetricSource} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="key" value={String(metric.key)} />
                        <input className={inputClass} name="rpc_name" defaultValue={metric.rpc_name} disabled={!isSuper} />
                        <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="is_enabled" defaultChecked={Boolean(metric.is_enabled)} disabled={!isSuper} /> Enabled</label>
                        {isSuper ? <button className={secondaryButtonClass} type="submit">Save</button> : null}
                      </form>
                    </td>
                    <td className="px-4 py-3">{metric.is_enabled ? "yes" : "no"}</td>
                    <td className={`px-4 py-3 text-xs ${call?.ok ? "text-emerald-700" : "text-red-700"}`}>{call?.message ?? "not checked"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Revisions</h2>
          <p className="mt-1 text-sm text-ink-muted">Super Admin can restore the latest snapshot for Home teasers, footer groups and footer links.</p>
        </div>
        <ul className="space-y-2">
          {revisions.map((revision) => (
            <li key={String(revision.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white p-3 text-sm">
              <span>{revision.content_type} · {revision.content_id} · {revision.change_kind} · {String(revision.created_at).slice(0, 19)}</span>
              {isSuper ? (
                <form action={restoreHomeRevision}>
                  <input type="hidden" name="table" value={String(revision.content_type)} />
                  <input type="hidden" name="id" value={String(revision.content_id)} />
                  <input type="hidden" name="revision_id" value={String(revision.id)} />
                  <button className={secondaryButtonClass} type="submit">Restore this revision</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

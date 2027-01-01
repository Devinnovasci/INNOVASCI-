import { Link } from "@/app/link";
import { requireAdmin } from "@/lib/auth";
import { webServiceBase } from "@/lib/web-service";
import { StatusBadge } from "../ui";

export const metadata = { title: "Overview" };

export default async function OverviewPage() {
  const { supabase, profile } = await requireAdmin();
  const [platforms, categories, approvals, audit] = await Promise.all([
    supabase.from("platforms").select("id, name, slug, status, updated_at").order("display_order"),
    supabase.from("platform_categories").select("id, name, status").order("display_order"),
    supabase.from("publish_approvals").select("id, status").eq("status", "pending"),
    profile.role === "content_admin"
      ? Promise.resolve({ data: [] as { id: number; table_name: string; action: string; at: string }[] })
      : supabase.from("audit_log").select("id, table_name, action, at").order("at", { ascending: false }).limit(8),
  ]);

  const rows = platforms.data ?? [];
  const count = (status: string) => rows.filter((row) => row.status === status).length;
  const roleName = profile.role.replaceAll("_", " ");
  const roleSummary =
    profile.role === "super_admin"
      ? "You have full CPMS access. You can publish, approve, manage access and do every System Admin and Content Admin task before those accounts exist."
      : profile.role === "system_admin"
        ? "Your workspace is operational: analytics, audit and read-only content review. Content editing and publishing stay with Super Admin and Content Admin."
        : "Your workspace is content operations: create drafts, upload media and submit for review. Publishing, approvals, relationships and audit stay with Super Admin.";
  const quickLinks =
    profile.role === "super_admin"
      ? [
          { href: "/team", label: "Create or invite administrators" },
          { href: "/approvals", label: "Open approvals" },
          { href: "/revisions", label: "Review revisions" },
          { href: "/audit", label: "Open audit log" },
        ]
      : profile.role === "system_admin"
        ? [
            { href: "/analytics", label: "Open analytics" },
            { href: "/audit", label: "Open audit log" },
            { href: "/research", label: "Research health" },
            { href: "/benchmarks", label: "Benchmark operations" },
          ]
        : [
            { href: "/home", label: "Edit Home drafts" },
            { href: "/about", label: "Edit About drafts" },
            { href: "/platforms", label: "Edit platform drafts" },
            { href: "/media", label: "Open media library" },
          ];

  // Without a shared secret every publish leaves the public pages on their old
  // copy, so say so on the page an administrator opens first.
  const deliveryWarning = process.env.REVALIDATE_SECRET
    ? null
    : `Public cache invalidation is not configured on this admin service. Publishing saves to the database but ${webServiceBase()} keeps serving cached pages until REVALIDATE_SECRET is set on both services.`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Platforms overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Public visibility is driven by record status. Drafts never leave the admin domain.
        </p>
      </div>

      {deliveryWarning ? (
        <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {deliveryWarning}
        </p>
      ) : null}

      <section className="rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Your workspace</p>
            <h2 className="mt-1 text-lg font-semibold capitalize text-ink">{roleName}</h2>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold uppercase tracking-wide text-ink">
            {roleName}
          </span>
        </div>
        <p className="mt-2 max-w-4xl text-sm text-ink-muted">{roleSummary}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {quickLinks.map((link) => (
            <li key={link.href}>
              <Link className="inline-flex rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-brand-deep hover:border-brand-deep" href={link.href}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Platforms", value: rows.length },
          { label: "Published", value: count("published") },
          { label: "In review", value: count("in_review") },
          { label: "Pending approvals", value: approvals.data?.length ?? 0 },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-line bg-white p-5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{stat.label}</dt>
            <dd className="mt-2 text-3xl font-semibold text-ink">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-semibold text-ink">Recently updated platforms</h2>
            <Link className="text-sm font-semibold text-brand-deep" href="/platforms">
              Open registry
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {rows.slice(0, 6).map((platform) => (
              <li key={platform.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <Link className="text-sm font-medium text-ink hover:text-brand-deep" href={`/platforms/${platform.id}`}>
                  {platform.name}
                </Link>
                <StatusBadge status={platform.status} />
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-semibold text-ink">Categories</h2>
            <Link className="text-sm font-semibold text-brand-deep" href="/categories">
              Manage
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {(categories.data ?? []).map((category) => (
              <li key={category.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-sm text-ink">{category.name}</span>
                <StatusBadge status={category.status} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-semibold text-ink">Recent audit events</h2>
          <Link className="text-sm font-semibold text-brand-deep" href="/audit">
            Open audit
          </Link>
        </div>
        {profile.role === "content_admin" ? (
          <p className="px-5 py-4 text-sm text-ink-muted">Audit history is restricted to reviewer roles.</p>
        ) : (audit.data ?? []).length === 0 ? (
          <p className="px-5 py-4 text-sm text-ink-muted">No audit events yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {(audit.data ?? []).map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="font-medium text-ink">
                  {entry.action} · {entry.table_name}
                </span>
                <time className="text-xs text-ink-muted">{new Date(entry.at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

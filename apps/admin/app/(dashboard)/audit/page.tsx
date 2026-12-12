import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Audit" };

export default async function AuditPage() {
  const { supabase, profile } = await requireAdmin();
  if (profile.role === "content_admin") {
    return (
      <div className="rounded-lg border border-line bg-white p-6">
        <h1 className="text-xl font-semibold text-ink">Audit</h1>
        <p className="mt-2 text-sm text-ink-muted">Audit history is restricted to reviewer roles.</p>
      </div>
    );
  }

  const { data: entries } = await supabase
    .from("audit_log")
    .select("*")
    .order("at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Audit log</h1>
        <p className="mt-1 text-sm text-ink-muted">Immutable record of publish, relationship and category changes.</p>
      </div>
      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Table</th>
              <th className="px-4 py-3">Row</th>
              <th className="px-4 py-3">Actor role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(entries ?? []).map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 text-xs text-ink-muted">{new Date(entry.at).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-ink">{entry.action}</td>
                <td className="px-4 py-3 text-ink-muted">{entry.table_name}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">{entry.row_id ?? "—"}</td>
                <td className="px-4 py-3 text-ink-muted">{entry.actor_role ?? "—"}</td>
              </tr>
            ))}
            {(entries ?? []).length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-ink-muted" colSpan={5}>
                  No audit events yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Revisions" };

export default async function RevisionsPage() {
  const { supabase } = await requireAdmin();
  const { data: revisions } = await supabase
    .from("content_revisions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Revisions</h1>
        <p className="mt-1 text-sm text-ink-muted">Snapshots are created automatically before content changes.</p>
      </div>
      <section className="space-y-3">
        {(revisions ?? []).map((revision) => (
          <details key={revision.id} className="rounded-lg border border-line bg-white p-4">
            <summary className="cursor-pointer text-sm font-medium text-ink">
              {revision.content_type} · {revision.change_kind} ·{" "}
              <span className="text-ink-muted">{new Date(revision.created_at).toLocaleString()}</span>
            </summary>
            <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs text-ink">
              {JSON.stringify(revision.snapshot, null, 2)}
            </pre>
          </details>
        ))}
        {(revisions ?? []).length === 0 ? <p className="text-sm text-ink-muted">No revisions yet.</p> : null}
      </section>
    </div>
  );
}

import { requireAdmin } from "@/lib/auth";
import { decideApproval } from "../../actions";
import { Notice, StatusBadge, inputClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const { data: approvals } = await supabase
    .from("publish_approvals")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Approvals</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Second-role sign-off for sensitive relationship claims. A requester cannot approve their own request.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} />

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Content</th>
              <th className="px-4 py-3">Required role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(approvals ?? []).map((approval) => {
              const canDecide = approval.status === "pending" && profile.role === approval.required_signoff_role;
              return (
                <tr key={approval.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{approval.content_type}</p>
                    <p className="font-mono text-xs text-ink-muted">{approval.content_id}</p>
                    {approval.notes ? <p className="text-xs text-ink-muted">{approval.notes}</p> : null}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{approval.required_signoff_role}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={approval.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {new Date(approval.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {canDecide ? (
                      <form action={decideApproval} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={approval.id} />
                        <input type="hidden" name="required_role" value={approval.required_signoff_role ?? ""} />
                        <input className={`${inputClass} mt-0 w-56`} name="notes" placeholder="Decision note" />
                        <button className={secondaryButtonClass} name="decision" value="approved" type="submit">
                          Approve
                        </button>
                        <button className={secondaryButtonClass} name="decision" value="rejected" type="submit">
                          Reject
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-ink-muted">
                        {approval.status === "pending"
                          ? `Waiting for ${approval.required_signoff_role}`
                          : approval.approved_at
                            ? new Date(approval.approved_at).toLocaleString()
                            : "—"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {(approvals ?? []).length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-ink-muted" colSpan={5}>
                  No approval requests.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

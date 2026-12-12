import { requireAdmin } from "@/lib/auth";
import {
  CONTENT_STATUSES,
  RELATIONSHIP_KINDS,
  RELATIONSHIP_LABELS,
  SENSITIVE_RELATIONSHIPS,
} from "@/lib/constants";
import { createRelationship, publishRelationship, requestSignoff } from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass, secondaryButtonClass } from "../../ui";

export const metadata = { title: "Relationships" };

export default async function RelationshipsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const [relationships, platforms, approvals] = await Promise.all([
    supabase.from("platform_relationships").select("*").order("display_order"),
    supabase.from("platforms").select("id, name, status").order("name"),
    supabase.from("publish_approvals").select("*").eq("content_type", "platform_relationships"),
  ]);
  const names = new Map((platforms.data ?? []).map((platform) => [platform.id, platform.name]));
  const approvalByContent = new Map((approvals.data ?? []).map((approval) => [approval.content_id, approval]));
  const isSuper = profile.role === "super_admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Relationships</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Edges appear publicly only when published. Data and compute claims need System Admin sign-off.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {isSuper ? (
        <section className="rounded-lg border border-line bg-white p-5">
          <h2 className="font-semibold text-ink">New relationship</h2>
          <form action={createRelationship} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <label className="xl:col-span-2">
              <span className={labelClass}>From</span>
              <select className={inputClass} name="from_platform_id" required>
                <option value="">Choose a platform</option>
                {(platforms.data ?? []).map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="xl:col-span-2">
              <span className={labelClass}>To</span>
              <select className={inputClass} name="to_platform_id" required>
                <option value="">Choose a platform</option>
                {(platforms.data ?? []).map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="xl:col-span-2">
              <span className={labelClass}>Kind</span>
              <select className={inputClass} name="kind" defaultValue="uses">
                {RELATIONSHIP_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {RELATIONSHIP_LABELS[kind]}
                  </option>
                ))}
              </select>
            </label>
            <label className="xl:col-span-2">
              <span className={labelClass}>Custom label (optional)</span>
              <input className={inputClass} name="label" />
            </label>
            <label>
              <span className={labelClass}>Order</span>
              <input className={inputClass} name="display_order" type="number" defaultValue={0} />
            </label>
            <label>
              <span className={labelClass}>Status</span>
              <select className={inputClass} name="status" defaultValue="draft">
                {CONTENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button className={buttonClass} type="submit">
                Create
              </button>
            </div>
          </form>
        </section>
      ) : (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          Only a Super Admin may create or publish relationships.
        </p>
      )}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">Edge</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sign-off</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(relationships.data ?? []).map((relationship) => {
              const approval = approvalByContent.get(relationship.id);
              const sensitive = SENSITIVE_RELATIONSHIPS.has(relationship.kind);
              return (
                <tr key={relationship.id}>
                  <td className="px-4 py-3">
                    <span className="font-medium text-ink">{names.get(relationship.from_platform_id)}</span>{" "}
                    <span className="text-ink-muted">
                      {relationship.label ?? RELATIONSHIP_LABELS[relationship.kind]}
                    </span>{" "}
                    <span className="font-medium text-ink">{names.get(relationship.to_platform_id)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={relationship.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {sensitive ? (approval ? `${approval.status} (${approval.required_signoff_role})` : "required") : "not required"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {isSuper && relationship.status !== "published" ? (
                        <form action={publishRelationship}>
                          <input type="hidden" name="id" value={relationship.id} />
                          <button className={secondaryButtonClass} type="submit">
                            Publish
                          </button>
                        </form>
                      ) : null}
                      {isSuper && sensitive && approval?.status !== "approved" ? (
                        <form action={requestSignoff} className="flex items-center gap-2">
                          <input type="hidden" name="content_id" value={relationship.id} />
                          <input type="hidden" name="notes" value="Data or compute relationship" />
                          <button className={secondaryButtonClass} type="submit">
                            Request sign-off
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

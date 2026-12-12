import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const { supabase } = await requireAdmin();
  const [views, platforms] = await Promise.all([
    supabase.from("platform_views").select("*").order("day", { ascending: false }).limit(200),
    supabase.from("platforms").select("id, name"),
  ]);
  const names = new Map((platforms.data ?? []).map((platform) => [platform.id, platform.name]));
  const totals = new Map<string, number>();
  for (const row of views.data ?? []) {
    if (!row.platform_id) continue;
    totals.set(row.platform_id, (totals.get(row.platform_id) ?? 0) + row.views);
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Aggregate platform views only. No IP address, user id or session is stored.
        </p>
      </div>
      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Views by platform</h2>
        <ul className="mt-3 divide-y divide-line">
          {ranked.map(([platformId, total]) => (
            <li key={platformId} className="flex items-center justify-between py-2 text-sm">
              <span className="text-ink">{names.get(platformId) ?? platformId}</span>
              <span className="font-semibold text-ink">{total}</span>
            </li>
          ))}
          {ranked.length === 0 ? <li className="py-2 text-sm text-ink-muted">No views recorded yet.</li> : null}
        </ul>
      </section>
      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-semibold text-ink">Daily rows</h2>
        <table className="mt-3 min-w-full divide-y divide-line text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="py-2">Day</th>
              <th className="py-2">Platform</th>
              <th className="py-2">Views</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(views.data ?? []).map((row) => (
              <tr key={row.id}>
                <td className="py-2 text-ink-muted">{row.day}</td>
                <td className="py-2 text-ink">{row.platform_id ? (names.get(row.platform_id) ?? row.platform_id) : "—"}</td>
                <td className="py-2 font-medium text-ink">{row.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

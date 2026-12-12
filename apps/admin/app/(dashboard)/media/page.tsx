import { requireAdmin } from "@/lib/auth";
import { uploadMedia } from "../../actions";
import { Notice, StatusBadge, buttonClass, inputClass, labelClass } from "../../ui";

export const metadata = { title: "Media" };

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const { data: assets } = await supabase.from("media_assets").select("*").order("created_at", { ascending: false });
  const canUpload = profile.role !== "system_admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Media</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Public brand and platform images. SVG, PNG, JPEG, WebP and AVIF up to 10 MB.
        </p>
      </div>

      <Notice error={params.error} ok={params.ok} />

      {canUpload ? (
        <form action={uploadMedia} className="grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-4">
          <label>
            <span className={labelClass}>File</span>
            <input
              className={inputClass}
              name="file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
              required
            />
          </label>
          <label>
            <span className={labelClass}>Alt text</span>
            <input className={inputClass} name="alt_text" />
          </label>
          <div className="flex items-end">
            <button className={buttonClass} type="submit">
              Upload
            </button>
          </div>
        </form>
      ) : (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-ink-muted">
          System Admin has read-only access to media.
        </p>
      )}

      <section className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Alt text</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Public</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(assets ?? []).map((asset) => (
              <tr key={asset.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{asset.file_name}</p>
                  <p className="font-mono text-xs text-ink-muted">
                    {asset.bucket}/{asset.path}
                  </p>
                </td>
                <td className="px-4 py-3 text-ink-muted">{asset.alt_text ?? "—"}</td>
                <td className="px-4 py-3 text-ink-muted">{asset.mime_type}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={asset.status} />
                </td>
                <td className="px-4 py-3 text-ink-muted">{asset.is_public ? "Yes" : "No"}</td>
              </tr>
            ))}
            {(assets ?? []).length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-ink-muted" colSpan={5}>
                  No media yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

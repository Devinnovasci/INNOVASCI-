import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { secretKey } from "../_shared/http.ts";

Deno.serve(async (request) => {
  if (request.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const kit = new URL(request.url).searchParams.get("kit") === "design" ? "design" : "press";
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    secretKey() ?? "",
    { auth: { persistSession: false } },
  );

  const { data, error } = await supabase
    .from("press_resource_files")
    .select("group_label,media_assets!inner(bucket,path,file_name,status,archived_at),content_items!inner(title,status,archived_at,is_demo)")
    .eq("kit", kit)
    .eq("content_items.status", "published")
    .eq("media_assets.status", "published")
    .is("content_items.archived_at", null)
    .is("media_assets.archived_at", null)
    .eq("content_items.is_demo", false)
    .order("display_order");

  if (error) return Response.json({ error: "Press bundle unavailable" }, { status: 503 });

  const files: Array<{ name: string; url: string }> = [];
  for (const row of data ?? []) {
    const asset = Array.isArray(row.media_assets) ? row.media_assets[0] : row.media_assets;
    const content = Array.isArray(row.content_items) ? row.content_items[0] : row.content_items;
    if (!asset || !content) continue;
    const { data: signed } = await supabase.storage.from(asset.bucket).createSignedUrl(asset.path, 300);
    if (!signed?.signedUrl) continue;
    files.push({ name: asset.file_name ?? asset.path.split("/").pop() ?? "asset", url: signed.signedUrl });
  }

  return Response.json({ kit, expiresIn: 300, files });
});

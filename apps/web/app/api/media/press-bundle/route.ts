import JSZip from "jszip";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const kit = request.nextUrl.searchParams.get("kit") === "design" ? "design" : "press";
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("press_resource_files")
    .select(
      "content_item_id,kit,group_label,display_order,media_assets!inner(id,bucket,path,file_name,mime_type,status,archived_at),content_items!inner(title,status,archived_at,is_demo,published_at)",
    )
    .eq("kit", kit)
    .eq("content_items.status", "published")
    .eq("media_assets.status", "published")
    .is("content_items.archived_at", null)
    .is("media_assets.archived_at", null)
    .eq("content_items.is_demo", false)
    .order("display_order");

  if (error) {
    return NextResponse.json({ error: "Press bundle unavailable" }, { status: 503 });
  }

  const zip = new JSZip();
  let added = 0;
  for (const row of data ?? []) {
    const asset = Array.isArray(row.media_assets) ? row.media_assets[0] : row.media_assets;
    const content = Array.isArray(row.content_items) ? row.content_items[0] : row.content_items;
    if (!asset || !content) continue;
    const { data: file, error: downloadError } = await supabase.storage
      .from(asset.bucket)
      .download(asset.path);
    if (downloadError || !file) continue;
    const group = (row.group_label ?? content.title ?? kit).replaceAll(/[^\w.-]+/g, "-");
    const name = asset.file_name || asset.path.split("/").pop() || "asset";
    zip.file(`${group}/${name}`, await file.arrayBuffer());
    added += 1;
  }

  if (added === 0) {
    return NextResponse.json({ error: "No approved files are available" }, { status: 404 });
  }

  const archive = await zip.generateAsync({ type: "arraybuffer" });
  return new NextResponse(archive, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="innovasci-${kit}-kit.zip"`,
      "cache-control": "private, no-store",
    },
  });
}

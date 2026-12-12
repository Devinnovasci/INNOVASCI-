import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function clientBucket(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.TRACK_VIEW_SALT ?? "innovasci-view-bucket";
  return createHash("sha256").update(`${ip}|${day}|${salt}`).digest("hex");
}

export async function POST(request: NextRequest) {
  let slug = "";
  let contentId = "";
  try {
    const body = (await request.json()) as { slug?: unknown; contentId?: unknown };
    slug = typeof body.slug === "string" ? body.slug : "";
    contentId = typeof body.contentId === "string" ? body.contentId : "";
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  if ((!SLUG.test(slug) || slug.length > 80) && (!UUID.test(contentId))) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    const supabase = createServiceClient();
    const bucket = clientBucket(request);

    const { data: allowed, error: limitError } = await supabase.rpc("consume_rate_limit", {
      p_bucket: `track-view:${bucket}`,
      p_limit: 60,
      p_window_seconds: 3600,
    });
    if (limitError || !allowed) return new NextResponse(null, { status: 204 });

    if (UUID.test(contentId)) {
      await supabase.rpc("increment_content_view", { p_content_item_id: contentId });
    } else {
      await supabase.rpc("increment_platform_view", { p_slug: slug });
    }
  } catch {
    // Analytics must never surface an error to the page.
  }

  return new NextResponse(null, { status: 204 });
}

import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVENTS = new Set(["view", "click", "external_redirect"]);

function clientBucket(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.TRACK_VIEW_SALT ?? "innovasci-branch-bucket";
  return createHash("sha256").update(`${ip}|${day}|${salt}`).digest("hex");
}

export async function POST(request: NextRequest) {
  let branchId = "";
  let event = "";
  try {
    const body = (await request.json()) as { branchId?: unknown; event?: unknown };
    branchId = typeof body.branchId === "string" ? body.branchId : "";
    event = typeof body.event === "string" ? body.event : "";
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  if (!UUID.test(branchId) || !EVENTS.has(event)) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    const supabase = createServiceClient();
    const { data: allowed, error: limitError } = await supabase.rpc("consume_rate_limit", {
      p_bucket: `track-branch:${clientBucket(request)}`,
      p_limit: 120,
      p_window_seconds: 3600,
    });
    if (limitError || !allowed) return new NextResponse(null, { status: 204 });

    await supabase.rpc("increment_branch_event", {
      p_branch_id: branchId,
      p_event: event,
    });
  } catch {
    // Analytics must never surface an error to the page.
  }

  return new NextResponse(null, { status: 204 });
}

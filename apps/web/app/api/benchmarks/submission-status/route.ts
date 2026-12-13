/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };

export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (token.length < 20 || token.length > 200) {
    return NextResponse.json({ error: "No submission matches that private token." }, { status: 404 });
  }
  const tokenHash = createHash("sha256").update(token).digest("hex");
  try {
    const supabase = createServiceClient() as unknown as LooseClient;
    const limited = await supabase.rpc("consume_rate_limit", {
      p_bucket: `submission-status:${tokenHash.slice(0, 24)}`,
      p_limit: 30,
      p_window_seconds: 3600,
    });
    if (limited.error || !limited.data) return NextResponse.json({ error: "Too many status checks." }, { status: 429 });
    const { data, error } = await supabase
      .from("model_submissions")
      .select("model_name, model_version, status, submitted_at")
      .eq("status_token_hash", tokenHash)
      .limit(1);
    if (error || !data?.length) return NextResponse.json({ error: "No submission matches that private token." }, { status: 404 });
    return NextResponse.json({
      model: `${data[0].model_name} ${data[0].model_version}`,
      status: data[0].status,
      submitted_at: data[0].submitted_at,
    }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Status lookup is unavailable." }, { status: 503 });
  }
}

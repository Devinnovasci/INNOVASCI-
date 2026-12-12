import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@innovasci/db/service";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const target = new URL("/media-insights", request.nextUrl.origin);
  if (!UUID.test(token)) {
    target.searchParams.set("newsletter", "invalid");
    return NextResponse.redirect(target);
  }
  try {
    const supabase = createServiceClient();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ confirmed_at: new Date().toISOString(), unsubscribed_at: null })
      .eq("id", token)
      .is("unsubscribed_at", null);
    target.searchParams.set("newsletter", error ? "error" : "confirmed");
  } catch {
    target.searchParams.set("newsletter", "error");
  }
  return NextResponse.redirect(target);
}

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { secretKey } from "../_shared/http.ts";

function equal(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const expected = Deno.env.get("ADMIN_ACTION_TOKEN") ?? "";
  if (!expected || !equal(request.headers.get("x-admin-token") ?? "", expected)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let payload: { id?: string; decision?: string; tier?: number; days?: number; nda_required?: boolean; nda_signed?: boolean; note?: string };
  try { payload = await request.json(); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  if (!payload.id || !["approved", "denied", "revoked"].includes(payload.decision ?? "")) return Response.json({ error: "Invalid request" }, { status: 400 });
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey() ?? "", { auth: { persistSession: false } });
  const update: Record<string, unknown> = { status: payload.decision, decision_note: payload.note ?? null };
  if (payload.decision === "approved") Object.assign(update, { approved_tier: Math.min(3, Math.max(1, payload.tier ?? 1)), expires_at: new Date(Date.now() + Math.max(1, payload.days ?? 30) * 86400000).toISOString(), nda_required: payload.nda_required ?? true, nda_signed: payload.nda_signed ?? false, revoked_at: null, revoked_by: null });
  if (payload.decision === "revoked") update.revoked_at = new Date().toISOString();
  const result = await supabase.from("data_room_access_requests").update(update).eq("id", payload.id);
  if (result.error) return Response.json({ error: result.error.message }, { status: 500 });
  return Response.json({ status: payload.decision }, { headers: { "cache-control": "no-store" } });
});

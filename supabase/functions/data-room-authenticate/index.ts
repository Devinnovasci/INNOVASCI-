import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { secretKey } from "../_shared/http.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Authentication required" }, { status: 401 });
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey() ?? "", { auth: { persistSession: false } });
  const user = await supabase.auth.getUser(token);
  if (!user.data.user) return Response.json({ error: "Authentication required" }, { status: 401 });
  const existing = await supabase.from("data_room_access_requests").select("id,status,auth_user_id").or(`auth_user_id.eq.${user.data.user.id},requester_email.eq.${String(user.data.user.email ?? "").toLowerCase()}`).in("status", ["requested", "authenticated", "approved"]).order("requested_at", { ascending: false }).limit(1).maybeSingle();
  if (!existing.data) return Response.json({ error: "No data-room request found" }, { status: 404 });
  if (!existing.data.auth_user_id || existing.data.status === "requested") await supabase.from("data_room_access_requests").update({ auth_user_id: user.data.user.id, ...(existing.data.status === "requested" ? { status: "authenticated", authenticated_at: new Date().toISOString() } : {}) }).eq("id", existing.data.id);
  await supabase.from("data_room_access_log").insert({ request_id: existing.data.id, actor_user_id: user.data.user.id, action: "authenticate" });
  return Response.json({ status: "authenticated" }, { headers: { "cache-control": "no-store" } });
});

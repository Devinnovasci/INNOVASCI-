import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { secretKey } from "../_shared/http.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const expected = Deno.env.get("CRON_SECRET") ?? "";
  if (!expected || request.headers.get("x-cron-secret") !== expected) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey() ?? "", { auth: { persistSession: false } });
  const candidates = await supabase.from("candidates").select("id").lt("retention_until", new Date().toISOString().slice(0, 10)).is("anonymized_at", null).limit(500);
  let erased = 0;
  for (const candidate of candidates.data ?? []) {
    const active = await supabase.from("applications").select("id").eq("candidate_id", candidate.id).not("application_status", "in", "(hired,rejected,withdrawn,talent_pool)").limit(1);
    if ((active.data ?? []).length > 0) continue;
    await supabase.from("candidates").update({ full_name: "Erased candidate", email: `erased+${candidate.id}@invalid.local`, phone: null, country: null, research_interests: null, preferred_location: null, portfolio_url: null, github_url: null, linkedin_url: null, skills: [], areas_of_interest: [], anonymized_at: new Date().toISOString() }).eq("id", candidate.id);
    await supabase.from("candidate_access_log").insert({ candidate_id: candidate.id, action: "retention_erasure" });
    erased += 1;
  }
  return Response.json({ erased }, { headers: { "cache-control": "no-store" } });
});

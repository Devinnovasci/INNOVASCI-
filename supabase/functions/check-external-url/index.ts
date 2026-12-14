import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { publishableKey, secretKey } from "../_shared/http.ts";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "content-type": "application/json",
};

async function reachable(url: string): Promise<boolean> {
  const signal = AbortSignal.timeout(8000);
  try {
    const head = await fetch(url, { method: "HEAD", redirect: "follow", signal });
    if (head.status !== 405 && head.status !== 501) return head.ok;
  } catch {
    // Fall through to GET; some sites reject HEAD.
  }
  try {
    const get = await fetch(url, { method: "GET", redirect: "follow", signal });
    return get.ok;
  } catch {
    return false;
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = publishableKey();
  const serviceKey = secretKey();
  const authorization = request.headers.get("authorization");
  if (!url || !anonKey || !serviceKey || !authorization) {
    return new Response(JSON.stringify({ error: "Authentication is required" }), {
      status: 401,
      headers: corsHeaders,
    });
  }

  const auth = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { authorization } },
  });
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Authentication is required" }), {
      status: 401,
      headers: corsHeaders,
    });
  }

  const { data: profile } = await auth.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "super_admin") {
    return new Response(JSON.stringify({ error: "Only a Super Admin may validate branch URLs" }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  let branchId = "";
  try {
    const body = (await request.json()) as { branchId?: unknown };
    branchId = typeof body.branchId === "string" ? body.branchId : "";
  } catch {
    // Handled below.
  }
  if (!branchId) {
    return new Response(JSON.stringify({ error: "branchId is required" }), {
      status: 400,
      headers: corsHeaders,
    });
  }

  const service = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: branch, error } = await service
    .from("branches")
    .select("id,external_url")
    .eq("id", branchId)
    .maybeSingle();
  if (error || !branch) {
    return new Response(JSON.stringify({ error: "Branch not found" }), {
      status: 404,
      headers: corsHeaders,
    });
  }
  if (!branch.external_url || !branch.external_url.startsWith("https://")) {
    return new Response(JSON.stringify({ error: "An HTTPS external URL is required" }), {
      status: 400,
      headers: corsHeaders,
    });
  }

  const ok = await reachable(branch.external_url);
  const { error: updateError } = await service
    .from("branches")
    .update({
      external_url_ok: ok,
      external_url_checked_at: new Date().toISOString(),
      external_url_confirmed: false,
      external_url_confirmed_reason: null,
    })
    .eq("id", branch.id);
  if (updateError) {
    return new Response(JSON.stringify({ error: "Validation could not be recorded" }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  return new Response(JSON.stringify({ ok, checkedAt: new Date().toISOString() }), {
    status: 200,
    headers: corsHeaders,
  });
});

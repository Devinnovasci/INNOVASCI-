import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json, methodNotAllowed, requiredEnv } from "../_shared/http.ts";

const NEXT: Record<string, string[]> = {
  submission: ["admin_review"],
  admin_review: ["qualification", "declined", "on_hold"],
  qualification: ["internal_routing", "declined", "on_hold"],
  internal_routing: ["team_review", "declined", "on_hold"],
  team_review: ["discussion", "declined", "on_hold"],
  discussion: ["approved", "declined", "on_hold"],
  on_hold: ["admin_review", "qualification", "internal_routing", "team_review", "discussion", "declined"],
};

async function email(to: string, subject: string, body: string): Promise<void> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("RESEND_FROM") ?? "InnovaSci <noreply@innovasci.ai>",
        to,
        subject,
        text: body,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // The decision is already recorded; email delivery is best effort.
  }
}

function slugify(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();

  const url = requiredEnv("SUPABASE_URL");
  const authorization = request.headers.get("authorization");
  if (!authorization) return json({ error: "Authentication is required" }, 401);
  const auth = createClient(url, requiredEnv("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { authorization } },
  });
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return json({ error: "Authentication is required" }, 401);
  const assurance = await auth.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance.data?.currentLevel !== "aal2") return json({ error: "MFA is required" }, 403);
  const { data: profile } = await auth.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "super_admin") return json({ error: "Only a Super Admin can decide applications" }, 403);

  const body = (await request.json().catch(() => ({}))) as {
    applicationId?: unknown;
    workflowStatus?: unknown;
    internalNotes?: unknown;
    createPartner?: unknown;
  };
  const applicationId = typeof body.applicationId === "string" ? body.applicationId : "";
  const workflowStatus = typeof body.workflowStatus === "string" ? body.workflowStatus : "";
  if (!applicationId || !workflowStatus) return json({ error: "applicationId and workflowStatus are required" }, 400);

  const service = createClient(url, requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const { data: application, error } = await service.from("partnership_applications").select("*").eq("id", applicationId).maybeSingle();
  if (error || !application) return json({ error: "Application not found" }, 404);
  if (!(NEXT[application.workflow_status] ?? []).includes(workflowStatus)) {
    return json({ error: `Invalid transition ${application.workflow_status} -> ${workflowStatus}` }, 409);
  }

  let resultingPartnerId: string | null = null;
  if (workflowStatus === "approved" && body.createPartner === true) {
    const base = slugify(application.organization) || `partner-${crypto.randomUUID().slice(0, 8)}`;
    const { data: existing } = await service.from("partners").select("id").eq("slug", base).maybeSingle();
    const slug = existing ? `${base}-${crypto.randomUUID().slice(0, 6)}` : base;
    const { data: partner, error: partnerError } = await service.from("partners").insert({
      name: application.organization,
      slug,
      partner_type_id: application.organization_type_id,
      website: application.website,
      country: application.country_region,
      destination_type: "internal",
      partner_status: "prospect",
      visibility: "internal_only",
      status: "draft",
      created_by: user.id,
      updated_by: user.id,
    }).select("id").single();
    if (partnerError || !partner) return json({ error: "The partner draft could not be created" }, 500);
    resultingPartnerId = partner.id;
  }

  const { error: updateError } = await service.from("partnership_applications").update({
    workflow_status: workflowStatus,
    internal_notes: typeof body.internalNotes === "string" ? body.internalNotes : application.internal_notes,
    resulting_partner_id: resultingPartnerId ?? application.resulting_partner_id,
    assigned_to: application.assigned_to ?? user.id,
  }).eq("id", application.id);
  if (updateError) return json({ error: "The decision could not be recorded" }, 500);

  const label = workflowStatus.replaceAll("_", " ");
  await email(application.email, `Your partnership application is now ${label}`, `Your application ${application.reference} has moved to ${label}. The partnerships team will contact you if anything else is needed.`);
  const { data: route } = await service.from("contact_routes").select("destination_email").eq("route_key", "partnerships").eq("is_active", true).maybeSingle();
  if (route?.destination_email) await email(route.destination_email, `Partnership application ${application.reference}: ${label}`, `${application.organization} moved to ${label}.`);

  return json({ applicationId: application.id, workflowStatus, resultingPartnerId });
});

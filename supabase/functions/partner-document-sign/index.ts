import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json, methodNotAllowed, requiredEnv } from "../_shared/http.ts";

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
  if (profile?.role !== "super_admin") return json({ error: "Only a Super Admin can sign partnership documents" }, 403);

  const body = (await request.json().catch(() => ({}))) as { documentId?: unknown };
  const documentId = typeof body.documentId === "string" ? body.documentId : "";
  if (!documentId) return json({ error: "documentId is required" }, 400);

  const service = createClient(url, requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const { data: document, error } = await service
    .from("partnership_documents")
    .select("id,title,storage_path")
    .eq("id", documentId)
    .maybeSingle();
  if (error || !document) return json({ error: "Document not found" }, 404);

  const { data: signed, error: signError } = await service.storage.from("private-documents").createSignedUrl(document.storage_path, 60);
  if (signError || !signed?.signedUrl) return json({ error: "The document could not be signed" }, 503);
  await service.from("audit_log").insert({
    actor: user.id,
    actor_role: profile.role,
    action: "document_access",
    table_name: "partnership_documents",
    row_id: document.id,
    diff: { title: document.title, channel: "partner-document-sign" },
  });
  return json({ url: signed.signedUrl, expiresIn: 60 });
});

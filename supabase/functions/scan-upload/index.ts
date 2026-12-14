import { corsHeaders, json, methodNotAllowed, secretKey } from "../_shared/http.ts";
import { scanArtifact } from "../_shared/security.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();
  const serviceKey = secretKey();
  const provided = request.headers.get("apikey") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!serviceKey || !provided || provided !== serviceKey) {
    return json({ error: "Service authentication is required" }, 401);
  }
  const body = (await request.json().catch(() => ({}))) as { path?: unknown };
  const path = typeof body.path === "string" ? body.path : "";
  if (!path) return json({ error: "path is required" }, 400);
  const scan = await scanArtifact(path);
  return json(scan, scan.clean ? 200 : 422);
});

import { corsHeaders, json, methodNotAllowed } from "../_shared/http.ts";
import { scanArtifact } from "../_shared/security.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return methodNotAllowed();
  const body = (await request.json().catch(() => ({}))) as { path?: unknown };
  const path = typeof body.path === "string" ? body.path : "";
  if (!path) return json({ error: "path is required" }, 400);
  const scan = await scanArtifact(path);
  return json(scan, scan.clean ? 200 : 422);
});

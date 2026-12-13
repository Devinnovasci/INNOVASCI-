Deno.serve(async (request) => {
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const secret = Deno.env.get("REVALIDATE_SECRET") ?? "";
  if (!secret || request.headers.get("x-revalidate-secret") !== secret) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const target = Deno.env.get("PUBLIC_APP_URL");
  if (!target) return Response.json({ error: "PUBLIC_APP_URL is not configured" }, { status: 503 });
  let payload: { paths?: string[]; tags?: string[] };
  try { payload = await request.json(); } catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  const response = await fetch(`${target.replace(/\/$/, "")}/api/revalidate`, { method: "POST", headers: { "content-type": "application/json", "x-revalidate-secret": secret }, body: JSON.stringify({ paths: payload.paths ?? [], tags: payload.tags ?? [] }) });
  return Response.json({ revalidated: response.ok }, { status: response.ok ? 200 : 502, headers: { "cache-control": "no-store" } });
});

import { corsHeaders, json, methodNotAllowed } from "../_shared/http.ts";

const PATHS = [
  "/benchmarks",
  "/benchmarks/explorer",
  "/benchmarks/leaderboard",
  "/benchmarks/methodology",
  "/benchmarks/submit",
];

Deno.serve(async (request) => {
  if (request.method !== "POST") return methodNotAllowed();
  const secret = Deno.env.get("REVALIDATE_SECRET");
  const siteUrl = Deno.env.get("SITE_URL") ?? Deno.env.get("NEXT_PUBLIC_SITE_URL");
  if (!secret || !siteUrl) return json({ error: "Revalidation is not configured" }, 500);

  const response = await fetch(`${siteUrl.replace(/\/$/, "")}/api/revalidate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": secret },
    body: JSON.stringify({ tags: ["benchmarks", "nav"], paths: PATHS }),
  });
  return json({ revalidated: response.ok, status: response.status }, response.ok ? 200 : 502);
});

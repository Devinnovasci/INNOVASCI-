// Database Webhook target: research hub, RMS records and laboratory platform links -> Next.js ISR.
const corsHeaders = { "content-type": "application/json" };

const RESEARCH_PATHS = [
  "/research",
  "/research/departments",
  "/research/laboratories",
  "/research/programs",
  "/research/projects",
  "/research/researchers",
  "/research/publications",
  "/research/resources",
  "/research/technologies",
  "/research/ip",
  "/research/partnerships",
  "/research/opportunities",
  "/research/impact",
  "/research/iird",
  "/research/iird/about",
];

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  const secret = Deno.env.get("REVALIDATE_SECRET");
  const siteUrl = Deno.env.get("SITE_URL") ?? Deno.env.get("NEXT_PUBLIC_SITE_URL");
  if (!secret || !siteUrl) {
    return new Response(JSON.stringify({ error: "Revalidation is not configured" }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  const response = await fetch(`${siteUrl.replace(/\/$/, "")}/api/revalidate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": secret },
    body: JSON.stringify({
      tags: ["research", "nav"],
      paths: RESEARCH_PATHS,
    }),
  });

  return new Response(JSON.stringify({ revalidated: response.ok, status: response.status }), {
    status: response.ok ? 200 : 502,
    headers: corsHeaders,
  });
});

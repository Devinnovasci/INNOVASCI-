// Database Webhook target: About CMS tables -> Next.js ISR.
const corsHeaders = { "content-type": "application/json" };

const ABOUT_PATHS = [
  "/about",
  "/about/mission",
  "/about/story",
  "/about/values",
  "/about/organization",
  "/about/leadership",
  "/about/team",
  "/about/science",
  "/about/presence",
  "/about/impact",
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
    body: JSON.stringify({ tags: ["about", "nav"], paths: ABOUT_PATHS }),
  });

  return new Response(JSON.stringify({ revalidated: response.ok, status: response.status }), {
    status: response.ok ? 200 : 502,
    headers: corsHeaders,
  });
});

// Database Webhook target: pipeline/program/milestone/template changes -> Next.js ISR.
const corsHeaders = { "content-type": "application/json" };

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

  let payload: {
    table?: string;
    record?: {
      slug?: string;
      platform_slug?: string;
      domain_slug?: string;
      platform_id?: string;
    } | null;
    old_record?: {
      slug?: string;
      platform_slug?: string;
      domain_slug?: string;
      platform_id?: string;
    } | null;
  } = {};
  try {
    payload = await request.json();
  } catch {
    // A webhook with no body still revalidates the pipelines surface.
  }

  const tags = new Set(["pipelines", "home", "nav"]);
  const paths = new Set(["/pipelines", "/pipelines/rss.xml", "/"]);

  for (const record of [payload.record, payload.old_record]) {
    if (!record) continue;
    if (record.slug) tags.add(`program:${record.slug}`);
    if (record.platform_slug) {
      tags.add(`pipeline:${record.platform_slug}`);
      paths.add(`/pipelines/${record.platform_slug}`);
      if (record.domain_slug) {
        paths.add(`/pipelines/${record.platform_slug}/${record.domain_slug}`);
      }
      if (record.domain_slug && record.slug) {
        paths.add(`/pipelines/${record.platform_slug}/${record.domain_slug}/${record.slug}`);
      } else if (record.slug) {
        paths.add(`/pipelines/${record.platform_slug}/${record.slug}`);
      }
    }
  }

  const response = await fetch(`${siteUrl.replace(/\/$/, "")}/api/revalidate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": secret },
    body: JSON.stringify({ tags: [...tags], paths: [...paths] }),
  });

  return new Response(JSON.stringify({ revalidated: response.ok, status: response.status }), {
    status: response.ok ? 200 : 502,
    headers: corsHeaders,
  });
});

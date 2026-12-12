// Database Webhook target: media content, events, coverage, presentation rows,
// RMS publications, platforms and pipelines -> Next.js ISR.
const corsHeaders = { "content-type": "application/json" };

const MEDIA_PATHS = [
  "/media-insights",
  "/media-insights/news",
  "/media-insights/insights",
  "/media-insights/blog",
  "/media-insights/publications",
  "/media-insights/coverage",
  "/media-insights/events",
  "/media-insights/press",
  "/media-insights/design-kit",
];

const DETAIL_PATHS: Record<string, string> = {
  news: "/media-insights/news",
  press_release: "/media-insights/news",
  insight: "/media-insights/insights",
  blog: "/media-insights/blog",
  media_coverage: "/media-insights/coverage",
  event: "/media-insights/events",
};

type Row = Record<string, unknown>;

type WebhookPayload = {
  table?: string;
  record?: Row | null;
  old_record?: Row | null;
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function addPath(paths: Set<string>, path: string) {
  if (paths.size < 24) paths.add(path);
}

async function rest(path: string): Promise<Row[]> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return [];
  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

async function addPlatformTarget(tags: Set<string>, paths: Set<string>, platformId: string) {
  const rows = await rest(`platforms?select=slug&id=eq.${encodeURIComponent(platformId)}&limit=1`);
  const slug = text(rows[0]?.slug);
  if (!slug) return;
  tags.add(`media:platform:${slug}`);
  addPath(paths, `/platforms/${slug}`);
}

async function addPipelineTarget(tags: Set<string>, paths: Set<string>, pipelineId: string) {
  const rows = await rest(`pipelines?select=slug&id=eq.${encodeURIComponent(pipelineId)}&limit=1`);
  const slug = text(rows[0]?.slug);
  if (!slug) return;
  tags.add(`media:pipeline:${slug}`);
  addPath(paths, `/pipelines/${slug}`);
}

async function addContentTarget(tags: Set<string>, paths: Set<string>, contentId: string) {
  const rows = await rest(
    `content_items?select=content_type,slug&id=eq.${encodeURIComponent(contentId)}&limit=1`,
  );
  const content = rows[0];
  if (!content) return;
  const contentType = text(content.content_type);
  const slug = text(content.slug);
  if (contentType) tags.add(`media:${contentType}`);
  const base = contentType ? DETAIL_PATHS[contentType] : null;
  if (base && slug) addPath(paths, `${base}/${slug}`);
}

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

  let payload: WebhookPayload = {};
  try {
    payload = (await request.json()) as WebhookPayload;
  } catch {
    payload = {};
  }

  const table = payload.table ?? "";
  const record = payload.record ?? payload.old_record ?? {};
  const tags = new Set<string>(["media", "nav", "research"]);
  const paths = new Set<string>(MEDIA_PATHS);

  const contentType =
    text(record.content_type) ??
    (table === "publications" || table === "publication_media_presentation" ? "publication" : null) ??
    (table === "platforms" ? "platform_update" : null) ??
    (table === "pipelines" ? "pipeline_update" : null);
  if (contentType) tags.add(`media:${contentType}`);

  const slug = text(record.slug);
  if (table === "publications" && slug) addPath(paths, `/media-insights/publications/${slug}`);

  if (table === "content_items") {
    const base = contentType ? DETAIL_PATHS[contentType] : null;
    if (base && slug) addPath(paths, `${base}/${slug}`);
    const id = text(record.id);
    if (id) {
      const relations = await rest(
        `content_relations?select=target_type,target_id&content_item_id=eq.${encodeURIComponent(id)}`,
      );
      for (const relation of relations) {
        const targetType = text(relation.target_type);
        const targetId = text(relation.target_id);
        if (!targetId) continue;
        if (targetType === "platform") await addPlatformTarget(tags, paths, targetId);
        if (targetType === "pipeline") await addPipelineTarget(tags, paths, targetId);
      }
    }
  }

  if (table === "content_relations") {
    const targetType = text(record.target_type);
    const targetId = text(record.target_id);
    if (targetType === "platform" && targetId) await addPlatformTarget(tags, paths, targetId);
    if (targetType === "pipeline" && targetId) await addPipelineTarget(tags, paths, targetId);
    const contentId = text(record.content_item_id);
    if (contentId) await addContentTarget(tags, paths, contentId);
  }

  if (table === "platforms" && slug) {
    tags.add("platforms");
    tags.add(`media:platform:${slug}`);
    addPath(paths, `/platforms/${slug}`);
  }

  if (table === "pipelines" && slug) {
    tags.add("pipelines");
    tags.add(`media:pipeline:${slug}`);
    addPath(paths, `/pipelines/${slug}`);
  }

  if (table === "publication_media_presentation") {
    const publicationId = text(record.publication_id);
    if (publicationId) {
      const rows = await rest(
        `publications?select=slug&id=eq.${encodeURIComponent(publicationId)}&limit=1`,
      );
      const publicationSlug = text(rows[0]?.slug);
      if (publicationSlug) addPath(paths, `/media-insights/publications/${publicationSlug}`);
    }
  }

  if (["event_items", "media_coverage_items", "press_resource_files"].includes(table)) {
    const contentId = text(record.content_item_id);
    if (contentId) await addContentTarget(tags, paths, contentId);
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

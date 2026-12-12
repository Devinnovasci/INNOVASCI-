import { getPipelineLanding } from "@/lib/data";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function programUrl(program: {
  platform_slug: string;
  domain_slug: string | null;
  slug: string;
}): string {
  return program.domain_slug
    ? `/pipelines/${program.platform_slug}/${program.domain_slug}/${program.slug}`
    : `/pipelines/${program.platform_slug}/${program.slug}`;
}

export async function GET() {
  const { programs } = await getPipelineLanding();
  const items = programs
    .map((program) => {
      const url = absoluteUrl(programUrl(program));
      return `<item>
  <title>${escapeXml(program.name ?? "Program")}</title>
  <link>${escapeXml(url)}</link>
  <guid isPermaLink="true">${escapeXml(url)}</guid>
  <description>${escapeXml(program.description ?? "")}</description>
</item>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${escapeXml(`Pipelines — ${SITE_NAME}`)}</title>
  <link>${escapeXml(absoluteUrl("/pipelines"))}</link>
  <description>${escapeXml("Published research pipelines and programs from InnovaSci AI Labs.")}</description>
  <language>en</language>
${items}
</channel>
</rss>`;

  return new Response(body, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

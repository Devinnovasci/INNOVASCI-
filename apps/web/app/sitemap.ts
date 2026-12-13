import type { MetadataRoute } from "next";
import { getPipelineSitemapRows, getSitemapEntries } from "@/lib/data";
import { getResearchSitemapRows } from "@/lib/research";
import { getMediaSitemapRows } from "@/lib/media";
import { getBranchSitemapRows } from "@/lib/branch-sites";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, pipelineRows, researchRows, mediaRows, branchRows] = await Promise.all([
    getSitemapEntries(),
    getPipelineSitemapRows(),
    getResearchSitemapRows(),
    getMediaSitemapRows(),
    getBranchSitemapRows(),
  ]);
  const mediaStatic = [
    "/media-insights",
    "/media-insights/news",
    "/media-insights/insights",
    "/media-insights/blog",
    "/media-insights/publications",
    "/media-insights/coverage",
    "/media-insights/events",
    "/media-insights/press",
    "/media-insights/design-kit",
  ].map((url) => ({
    url,
    lastModified: new Date().toISOString(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const staticRoutes = [
    { url: "/branches", lastModified: new Date().toISOString(), changeFrequency: "weekly" as const, priority: 0.8 },
  ];
  const seen = new Set<string>();
  return [...entries, ...pipelineRows, ...researchRows, ...mediaStatic, ...mediaRows, ...branchRows, ...staticRoutes]
    .filter((entry) => {
      if (seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    })
    .map((entry) => ({
      url: absoluteUrl(entry.url),
      lastModified: new Date(entry.lastModified),
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }));
}

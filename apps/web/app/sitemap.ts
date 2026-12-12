import type { MetadataRoute } from "next";
import { getPipelineSitemapRows, getSitemapEntries } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, pipelineRows] = await Promise.all([
    getSitemapEntries(),
    getPipelineSitemapRows(),
  ]);
  return [...entries, ...pipelineRows].map((entry) => ({
    url: absoluteUrl(entry.url),
    lastModified: new Date(entry.lastModified),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}

import type { MetadataRoute } from "next";
import { getAboutSitemapRows } from "@/lib/about";
import { getPipelineSitemapRows, getSitemapEntries } from "@/lib/data";
import { getResearchSitemapRows } from "@/lib/research";
import { getMediaSitemapRows } from "@/lib/media";
import { getBranchSitemapRows } from "@/lib/branch-sites";
import { getBenchmarkSitemapRows } from "@/lib/benchmarks";
import { getCollaborationSitemapRows } from "@/lib/collaborations";
import { getInvestorSitemapRows } from "@/lib/investors";
import { getCareerSitemapRows } from "@/lib/careers";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 300;

async function safeRows<T>(promise: Promise<T[]>): Promise<T[]> {
  try {
    return await promise;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, pipelineRows, researchRows, mediaRows, branchRows, aboutRows, benchmarkRows, collaborationRows, investorRows, careerRows] = await Promise.all([
    safeRows(getSitemapEntries()),
    safeRows(getPipelineSitemapRows()),
    safeRows(getResearchSitemapRows()),
    safeRows(getMediaSitemapRows()),
    safeRows(getBranchSitemapRows()),
    safeRows(getAboutSitemapRows()),
    safeRows(getBenchmarkSitemapRows()),
    safeRows(getCollaborationSitemapRows()),
    safeRows(getInvestorSitemapRows()),
    safeRows(getCareerSitemapRows()),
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
    { url: "/collaborations", lastModified: new Date().toISOString(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: "/contact", lastModified: new Date().toISOString(), changeFrequency: "monthly" as const, priority: 0.5 },
  ];
  const seen = new Set<string>();
  return [...entries, ...pipelineRows, ...researchRows, ...mediaStatic, ...mediaRows, ...branchRows, ...aboutRows, ...benchmarkRows, ...collaborationRows, ...investorRows, ...careerRows, ...staticRoutes]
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

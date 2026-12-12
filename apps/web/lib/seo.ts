import type { PipelineSummary, Platform, PublicPipeline, PublicProgram } from "@innovasci/db";
import { PLATFORM_TYPE_LABELS, SITE_NAME, absoluteUrl, type PlatformType } from "./site";

type JsonLdGraph = {
  "@context": "https://schema.org";
  "@graph": Array<Record<string, unknown>>;
};

export function buildPlatformJsonLd(
  platform: Pick<Platform, "name" | "slug" | "short_description" | "tagline" | "platform_type">,
  categoryName: string | null,
): JsonLdGraph {
  const description =
    platform.short_description?.trim() || platform.tagline?.trim() || undefined;

  const application: Record<string, unknown> = {
    "@type": "SoftwareApplication",
    name: platform.name,
    url: absoluteUrl(`/platforms/${platform.slug}`),
    applicationCategory: PLATFORM_TYPE_LABELS[platform.platform_type as PlatformType],
  };
  if (description) application.description = description;
  if (categoryName) application.applicationSubCategory = categoryName;

  return {
    "@context": "https://schema.org",
    "@graph": [
      application,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Platforms",
            item: absoluteUrl("/platforms"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: platform.name,
            item: absoluteUrl(`/platforms/${platform.slug}`),
          },
        ],
      },
    ],
  };
}

export function buildPlatformsCollectionJsonLd(
  platforms: Array<Pick<Platform, "name" | "slug">>,
): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `Platforms — ${SITE_NAME}`,
        url: absoluteUrl("/platforms"),
      },
      {
        "@type": "ItemList",
        numberOfItems: platforms.length,
        itemListElement: platforms.map((platform, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: platform.name,
          url: absoluteUrl(`/platforms/${platform.slug}`),
        })),
      },
    ],
  };
}

export function buildPipelinesCollectionJsonLd(
  summaries: Array<Pick<PipelineSummary, "platform_slug" | "platform_name" | "pipeline_name" | "domain" | "domain_slug" | "pipeline_id">>,
): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `Pipelines — ${SITE_NAME}`,
        url: absoluteUrl("/pipelines"),
      },
      {
        "@type": "ItemList",
        numberOfItems: summaries.length,
        itemListElement: summaries.map((summary, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: summary.domain ?? summary.pipeline_name,
          url: absoluteUrl(
            summary.domain_slug
              ? `/pipelines/${summary.platform_slug}/${summary.domain_slug}`
              : `/pipelines/${summary.platform_slug}`,
          ),
        })),
      },
    ],
  };
}

export function buildPipelineHubJsonLd(
  platform: Pick<Platform, "name" | "slug" | "short_description" | "tagline">,
  pipelines: Array<Pick<PublicPipeline, "name" | "domain" | "domain_slug">>,
): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${platform.name} Pipeline — ${SITE_NAME}`,
        url: absoluteUrl(`/pipelines/${platform.slug}`),
        description: platform.short_description?.trim() || platform.tagline?.trim() || undefined,
        about: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      },
      {
        "@type": "ItemList",
        numberOfItems: pipelines.length,
        itemListElement: pipelines.map((pipeline, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: pipeline.domain ?? pipeline.name,
          url: absoluteUrl(
            pipeline.domain_slug
              ? `/pipelines/${platform.slug}/${pipeline.domain_slug}`
              : `/pipelines/${platform.slug}`,
          ),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Pipelines", item: absoluteUrl("/pipelines") },
          { "@type": "ListItem", position: 3, name: platform.name, item: absoluteUrl(`/pipelines/${platform.slug}`) },
        ],
      },
    ],
  };
}

export function buildProgramJsonLd(
  program: Pick<PublicProgram, "name" | "slug" | "description" | "domain_slug" | "scientific_domain">,
  platform: Pick<Platform, "name" | "slug">,
  pipeline: Pick<PublicPipeline, "name" | "domain" | "domain_slug"> | null,
  structuredDataReviewed = false,
): JsonLdGraph {
  const url = program.domain_slug
    ? `/pipelines/${platform.slug}/${program.domain_slug}/${program.slug}`
    : `/pipelines/${platform.slug}/${program.slug}`;
  const page: Record<string, unknown> = {
    "@type": "WebPage",
    name: program.name,
    url: absoluteUrl(url),
    isPartOf: { "@type": "CollectionPage", name: "Pipelines", url: absoluteUrl("/pipelines") },
  };
  if (program.description?.trim()) page.description = program.description.trim();
  if (program.scientific_domain?.length) page.keywords = program.scientific_domain.join(", ");

  const graph: Array<Record<string, unknown>> = [page];
  if (structuredDataReviewed) {
    const project: Record<string, unknown> = {
      "@type": "ResearchProject",
      name: program.name,
      url: absoluteUrl(url),
      parentOrganization: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      funder: {
        "@type": "Organization",
        name: platform.name,
        url: absoluteUrl(`/pipelines/${platform.slug}`),
      },
    };
    if (program.description?.trim()) project.description = program.description.trim();
    if (program.scientific_domain?.length) project.keywords = program.scientific_domain.join(", ");
    graph.unshift(project);
  }

  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Pipelines", item: absoluteUrl("/pipelines") },
      { "@type": "ListItem", position: 3, name: platform.name, item: absoluteUrl(`/pipelines/${platform.slug}`) },
      ...(pipeline?.domain_slug
        ? [{
            "@type": "ListItem",
            position: 4,
            name: pipeline.domain ?? pipeline.name,
            item: absoluteUrl(`/pipelines/${platform.slug}/${pipeline.domain_slug}`),
          }]
        : []),
      {
        "@type": "ListItem",
        position: pipeline?.domain_slug ? 5 : 4,
        name: program.name,
        item: absoluteUrl(url),
      },
    ],
  });

  return { "@context": "https://schema.org", "@graph": graph };
}

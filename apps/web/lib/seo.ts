import type { PipelineSummary, Platform, PublicPipeline, PublicProgram, ResearchPublication } from "@innovasci/db";
import type { BranchGroup } from "./branches";
import type { ResearchLanding } from "./research";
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


export function buildBranchesCollectionJsonLd(groups: BranchGroup[]): JsonLdGraph {
  const branches = groups.flatMap((group) => group.branches);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `Branches — ${SITE_NAME}`,
        url: absoluteUrl("/branches"),
      },
      {
        "@type": "ItemList",
        numberOfItems: branches.length,
        itemListElement: branches.map((branch, index) => {
          const url =
            branch.destinationType === "INTERNAL" && branch.internalRoute
              ? absoluteUrl(branch.internalRoute)
              : branch.externalUrl;
          const item: Record<string, unknown> = {
            "@type": branch.entityType === "INSTITUTE" ? "ResearchOrganization" : "Organization",
            name: branch.name,
            url,
          };
          const description = branch.shortDescription?.trim() || branch.tagline?.trim();
          if (description) item.description = description;
          return {
            "@type": "ListItem",
            position: index + 1,
            item,
          };
        }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Branches", item: absoluteUrl("/branches") },
        ],
      },
    ],
  };
}

export function buildBranchPageJsonLd(input: {
  name: string;
  description?: string | null;
  route: string;
  parentName: string;
  parentRoute: string;
}): JsonLdGraph {
  const page: Record<string, unknown> = {
    "@type": "WebPage",
    name: input.name,
    url: absoluteUrl(input.route),
  };
  if (input.description) page.description = input.description;

  return {
    "@context": "https://schema.org",
    "@graph": [
      page,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Branches", item: absoluteUrl("/branches") },
          { "@type": "ListItem", position: 3, name: input.parentName, item: absoluteUrl(input.parentRoute) },
          { "@type": "ListItem", position: 4, name: input.name, item: absoluteUrl(input.route) },
        ],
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

function researchInstituteName(landing: ResearchLanding): string {
  const content = landing.sections.institute?.content;
  if (content && typeof content === "object" && !Array.isArray(content)) {
    const name = (content as Record<string, unknown>).institute_name;
    if (typeof name === "string" && name.trim()) return name;
  }
  return "InnovaSci Institute of Research & Development (IIR&D)";
}

export function buildResearchHubJsonLd(landing: ResearchLanding): JsonLdGraph {
  const instituteName = researchInstituteName(landing);
  const instituteUrl = absoluteUrl("/research/iird");
  const organization = {
    "@type": "Organization",
    "@id": `${instituteUrl}#organization`,
    name: instituteName,
    url: instituteUrl,
    parentOrganization: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    department: landing.departments.map((department) => ({
      "@type": "Organization",
      name: department.name,
      url: absoluteUrl("/research/departments"),
    })),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "CollectionPage",
        name: `${instituteName} — Research`,
        url: absoluteUrl("/research"),
        about: { "@id": `${instituteUrl}#organization` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: landing.departments.length,
          itemListElement: landing.departments.map((department, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: department.name,
            url: absoluteUrl("/research/departments"),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Research", item: absoluteUrl("/research") },
        ],
      },
    ],
  };
}

export function buildResearchPublicationsJsonLd(publications: ResearchPublication[]): JsonLdGraph {
  const cited = publications.filter((publication) => publication.doi || publication.url);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `Publications — ${SITE_NAME}`,
        url: absoluteUrl("/research/publications"),
      },
      {
        "@type": "ItemList",
        numberOfItems: cited.length,
        itemListElement: cited.map((publication, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "ScholarlyArticle",
            name: publication.title,
            headline: publication.title,
            datePublished: String(publication.published_year),
            author: (publication.authors ?? []).map((name) => ({ "@type": "Person", name })),
            ...(publication.doi ? { identifier: `https://doi.org/${publication.doi}` } : {}),
            ...(publication.url ? { url: publication.url } : {}),
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Research", item: absoluteUrl("/research") },
          { "@type": "ListItem", position: 3, name: "Publications", item: absoluteUrl("/research/publications") },
        ],
      },
    ],
  };
}

export function buildAboutJsonLd(input: {
  title: string;
  description?: string | null;
  route: string;
  subpage?: string | null;
  headquarters?: { city: string | null; country: string | null } | null;
}): JsonLdGraph {
  const organization: Record<string, unknown> = {
    "@type": "Organization",
    "@id": absoluteUrl("/about#organization"),
    name: SITE_NAME,
    url: absoluteUrl("/about"),
  };
  if (input.headquarters && (input.headquarters.city || input.headquarters.country)) {
    organization.address = {
      "@type": "PostalAddress",
      ...(input.headquarters.city ? { addressLocality: input.headquarters.city } : {}),
      ...(input.headquarters.country ? { addressCountry: input.headquarters.country } : {}),
    };
  }

  const page: Record<string, unknown> = {
    "@type": "AboutPage",
    name: input.title,
    url: absoluteUrl(input.route),
    about: { "@id": absoluteUrl("/about#organization") },
  };
  if (input.description) page.description = input.description;

  const crumbs: Array<Record<string, unknown>> = [
    { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
    { "@type": "ListItem", position: 2, name: "About", item: absoluteUrl("/about") },
  ];
  if (input.subpage) {
    crumbs.push({
      "@type": "ListItem",
      position: 3,
      name: input.subpage,
      item: absoluteUrl(input.route),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": [organization, page, { "@type": "BreadcrumbList", itemListElement: crumbs }],
  };
}

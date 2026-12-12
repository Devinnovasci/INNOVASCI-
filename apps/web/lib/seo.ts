import type { Platform } from "@innovasci/db";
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

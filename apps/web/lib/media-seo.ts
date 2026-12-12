import type { MediaCardItem, MediaContentDetail, MediaPublicationDetail } from "./media";
import { absoluteUrl, SITE_NAME } from "./site";

type JsonLdGraph = {
  "@context": "https://schema.org";
  "@graph": Array<Record<string, unknown>>;
};

function breadcrumbs(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildMediaLandingJsonLd(items: MediaCardItem[]): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `Media & Insights — ${SITE_NAME}`,
        url: absoluteUrl("/media-insights"),
      },
      {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.slice(0, 20).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.title,
          url: absoluteUrl(item.route),
        })),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Media & Insights", path: "/media-insights" },
      ]),
    ],
  };
}

export function buildMediaCollectionJsonLd(
  title: string,
  path: string,
  items: MediaCardItem[],
): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${title} — ${SITE_NAME}`,
        url: absoluteUrl(path),
      },
      {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.slice(0, 50).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.title,
          url: absoluteUrl(item.route),
        })),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Media & Insights", path: "/media-insights" },
        { name: title, path },
      ]),
    ],
  };
}

export function buildMediaContentJsonLd(detail: MediaContentDetail): JsonLdGraph {
  const content = detail.content;
  const type = content.content_type ?? "news";
  const path = content.slug
    ? type === "news" || type === "press_release"
      ? `/media-insights/news/${content.slug}`
      : type === "blog"
        ? `/media-insights/blog/${content.slug}`
        : type === "media_coverage"
          ? `/media-insights/coverage/${content.slug}`
          : type === "event"
            ? `/media-insights/events/${content.slug}`
            : `/media-insights/insights/${content.slug}`
    : "/media-insights";
  const url = absoluteUrl(path);
  const authors = Array.isArray(content.authors)
    ? (content.authors as Array<{ name?: string }>).flatMap((author) =>
        author.name ? [{ "@type": "Person", name: author.name }] : [],
      )
    : [];
  const graph: Array<Record<string, unknown>> = [];

  if (type === "event" && detail.event) {
    graph.push({
      "@type": "Event",
      name: content.title,
      url,
      startDate: detail.event.starts_at,
      endDate: detail.event.ends_at ?? undefined,
      eventStatus:
        detail.event.event_status === "past"
          ? "https://schema.org/EventScheduled"
          : detail.event.event_status === "live"
            ? "https://schema.org/EventScheduled"
            : "https://schema.org/EventScheduled",
      location: detail.event.location
        ? { "@type": "Place", name: detail.event.location }
        : undefined,
      organizer: detail.event.organizer
        ? { "@type": "Organization", name: detail.event.organizer }
        : undefined,
    });
  } else if (type === "media_coverage" && detail.coverage) {
    graph.push({
      "@type": "NewsArticle",
      headline: content.title,
      url,
      datePublished: content.published_at ?? undefined,
      isBasedOn: detail.coverage.external_url,
      publisher: { "@type": "Organization", name: detail.coverage.publication_name },
      about: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    });
  } else {
    const articleType =
      type === "news" || type === "press_release"
        ? "NewsArticle"
        : type === "blog"
          ? "BlogPosting"
          : "Article";
    graph.push({
      "@type": articleType,
      headline: content.title,
      name: content.title,
      url,
      datePublished: content.published_at ?? undefined,
      dateModified: content.updated_at ?? undefined,
      author: authors.length > 0 ? authors : undefined,
      publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      description: content.excerpt ?? undefined,
    });
  }

  graph.push(
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Media & Insights", path: "/media-insights" },
      { name: content.title ?? "Story", path },
    ]),
  );
  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildMediaPublicationJsonLd(detail: MediaPublicationDetail): JsonLdGraph {
  const publication = detail.publication;
  const path = `/media-insights/publications/${publication.slug}`;
  const authors = Array.isArray(publication.authors)
    ? (publication.authors as Array<{ name?: string }>).flatMap((author) =>
        author.name ? [{ "@type": "Person", name: author.name }] : [],
      )
    : [];
  const graph: Array<Record<string, unknown>> = [
    {
      "@type": "ScholarlyArticle",
      headline: publication.title,
      name: publication.title,
      url: absoluteUrl(path),
      datePublished: publication.published_at ?? undefined,
      dateModified: publication.updated_at ?? undefined,
      author: authors.length > 0 ? authors : undefined,
      description: publication.media_facing_summary ?? publication.abstract ?? undefined,
      identifier: publication.doi ?? undefined,
      sameAs: publication.url ?? undefined,
      isPartOf: publication.department_name
        ? { "@type": "Organization", name: publication.department_name }
        : undefined,
    },
    breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Media & Insights", path: "/media-insights" },
      { name: "Research & Publications", path: "/media-insights/publications" },
      { name: publication.title ?? "Publication", path },
    ]),
  ];
  return { "@context": "https://schema.org", "@graph": graph };
}

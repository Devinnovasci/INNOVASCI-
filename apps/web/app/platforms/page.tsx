import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CategorySection } from "@/components/category-section";
import { EcosystemTree } from "@/components/ecosystem-tree";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { PlatformFilters } from "@/components/platform-filters";
import { RelationshipGraph } from "@/components/relationship-graph";
import {
  getPlatformListing,
  getPlatformMenu,
  getPlatformsPage,
  getRelationshipEdges,
} from "@/lib/data";
import { filtersToQuery, hasActiveFilters, parseFilters } from "@/lib/filters";
import { buildPlatformsCollectionJsonLd } from "@/lib/seo";
import { RELATIONSHIP_LABELS } from "@/lib/site";

export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;

function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getPlatformsPage();
  const title = seo?.title?.trim() || page?.title || "Platforms";
  const description = seo?.description?.trim() || undefined;

  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || "/platforms" },
    openGraph: {
      title,
      description,
      url: "/platforms",
      type: "website",
    },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PlatformsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const active = hasActiveFilters(filters);

  const [menu, listing, edges, pageData] = await Promise.all([
    getPlatformMenu(),
    getPlatformListing(filters.q, filters.category, filters.type, filters.featured),
    getRelationshipEdges(),
    getPlatformsPage(),
  ]);

  const grouped = menu
    .map((category) => ({
      ...category,
      platforms: listing.filter((platform) => platform.categorySlug === category.slug),
    }))
    .filter((category) => category.platforms.length > 0);

  const platformsById = new Map(
    menu.flatMap((category) =>
      category.platforms.map((platform) => [platform.id, platform] as const),
    ),
  );

  const heroSection = pageData.sections.find(
    (section) => section.type === "hero" && section.status === "published",
  );
  const heroData = sectionData(heroSection?.data);
  const heroHeading = textField(heroData, "heading") || pageData.page?.title || "Platforms";
  const heroBody = textField(heroData, "body");

  const ctaSection = pageData.sections.find(
    (section) => section.type === "cta" && section.status === "published",
  );
  const ctaData = sectionData(ctaSection?.data);

  const nodes = menu.flatMap((category) =>
    category.platforms.map((platform) => ({
      id: platform.id,
      slug: platform.slug,
      name: platform.name,
      acronym: platform.acronym,
      categorySlug: category.slug,
      order: platform.displayOrder,
    })),
  );

  return (
    <>
      <JsonLd data={buildPlatformsCollectionJsonLd(listing)} />

      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Platforms" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
            PLATFORMS
          </p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {heroHeading}
          </h1>
          {heroBody ? (
            <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{heroBody}</p>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {menu.length === 0 ? (
          <EmptyState
            title="No published platforms yet"
            message="Platform records appear here only after they are approved and published in CPMS."
          />
        ) : (
          <>
            <section aria-labelledby="platform-search-heading" className="space-y-4">
              <h2 id="platform-search-heading" className="text-lg font-semibold text-ink">
                Search and filter
              </h2>
              <PlatformFilters categories={menu} filters={filters} />
              {active ? (
                <p className="text-sm text-ink-muted" role="status">
                  {listing.length} published {listing.length === 1 ? "platform" : "platforms"} match
                  your filters.{" "}
                  <Link href="/platforms" className="font-semibold text-brand-deep underline-offset-4 hover:underline">
                    Clear filters
                  </Link>
                </p>
              ) : null}
            </section>

            <section aria-labelledby="platform-categories-heading" className="space-y-5">
              <h2 id="platform-categories-heading" className="text-lg font-semibold text-ink">
                Platform categories
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-4">
                {menu.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/platforms?category=${encodeURIComponent(category.slug)}`}
                      className="flex h-full flex-col rounded-lg border border-line bg-white p-5 transition hover:border-brand-blue hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      <span className="text-sm font-semibold leading-snug text-ink">
                        {category.name}
                      </span>
                      <span className="mt-3 text-xs font-medium uppercase tracking-wide text-ink-muted">
                        {category.platforms.length}{" "}
                        {category.platforms.length === 1 ? "platform" : "platforms"}
                      </span>
                      <span className="mt-auto pt-4 text-xs font-semibold uppercase tracking-wide text-brand-deep">
                        View category →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {grouped.length === 0 ? (
              <EmptyState
                title="No platforms match your filters"
                message="Try a different category, platform type or search term."
                action={{ label: "Reset filters", href: "/platforms" }}
              />
            ) : (
              grouped.map((category) => <CategorySection key={category.id} category={category} />)
            )}

            <section aria-labelledby="platform-ecosystem-heading" className="space-y-5">
              <h2 id="platform-ecosystem-heading" className="text-lg font-semibold text-ink">
                Platform ecosystem
              </h2>
              <EcosystemTree categories={menu} />
            </section>

            <section aria-labelledby="platform-flows-heading" className="space-y-5">
              <h2 id="platform-flows-heading" className="text-lg font-semibold text-ink">
                How the platforms work together
              </h2>
              {edges.length === 0 ? (
                <EmptyState
                  title="No published flows yet"
                  message="Published platform relationships will be listed here."
                />
              ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                  {edges.map((edge) => {
                    const from = platformsById.get(edge.from);
                    const to = platformsById.get(edge.to);
                    if (!from || !to) return null;
                    return (
                      <li key={edge.id} className="rounded-lg border border-line bg-white p-4 text-sm">
                        <span className="font-semibold text-ink">{from.name}</span>{" "}
                        <span className="text-ink-muted">
                          {edge.label || RELATIONSHIP_LABELS[edge.kind]}
                        </span>{" "}
                        <span className="font-semibold text-ink">{to.name}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="platform-relationships-heading" className="space-y-5">
              <h2 id="platform-relationships-heading" className="text-lg font-semibold text-ink">
                Platform relationships
              </h2>
              <RelationshipGraph
                nodes={nodes}
                edges={edges.map((edge) => ({
                  id: edge.id,
                  from: edge.from,
                  to: edge.to,
                  kind: edge.kind,
                  label: edge.label,
                }))}
                categories={menu.map((category) => ({
                  slug: category.slug,
                  name: category.name,
                  order: category.display_order,
                }))}
              />
            </section>
          </>
        )}

        <section className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-12 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">
            {textField(ctaData, "heading") || "Collaborations and contact"}
          </h2>
          {textField(ctaData, "body") ? (
            <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">
              {textField(ctaData, "body")}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/collaborations"
              className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              {textField(ctaData, "primary_label") || "Collaborations"}
            </Link>
            <Link
              href="/contact"
              className="rounded-md border border-white/60 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
            >
              {textField(ctaData, "secondary_label") || "Contact"}
            </Link>
          </div>
        </section>

        {active ? (
          <p className="text-center text-xs text-ink-muted">
            Showing a filtered view.{" "}
            <Link href={`/platforms${filtersToQuery({})}`} className="font-semibold text-brand-deep">
              View all platforms
            </Link>
          </p>
        ) : null}
      </div>
    </>
  );
}

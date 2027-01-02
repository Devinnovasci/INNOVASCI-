import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import {
  CoverageList,
  EventList,
  MediaCard,
  MediaGrid,
  MediaSectionHeading,
  PublicationCard,
} from "@/components/media-cards";
import { MediaSearch } from "@/components/media-search";
import { NewsletterForm } from "@/components/newsletter-form";
import {
  MEDIA_BASE,
  getMediaLanding,
  getMediaSearch,
  hasMediaFilters,
  parseMediaFilters,
  sectionData,
  textField,
} from "@/lib/media";
import { buildMediaLandingJsonLd } from "@/lib/media-seo";

export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata(): Promise<Metadata> {
  const landing = await getMediaLanding();
  const title = landing.seo?.title?.trim() || landing.page?.title || "Media & Insights";
  const description =
    landing.seo?.description?.trim() ||
    "InnovaSci news, scientific insights, publications, media coverage, events and press resources.";
  return {
    title,
    description,
    alternates: { canonical: landing.seo?.canonical_path || MEDIA_BASE },
    openGraph: { title, description, url: MEDIA_BASE, type: "website" },
    robots: landing.seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function MediaInsightsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseMediaFilters(params);
  const landing = await getMediaLanding();
  const filtersActive = hasMediaFilters(filters);
  const searchResults = filtersActive ? await getMediaSearch(filters) : [];
  const hero = landing.sections.find((section) => section.type === "hero" && section.status === "published");
  const heroData = sectionData(hero?.data);
  const heroHeading = textField(heroData, "heading") || "MEDIA & INSIGHTS";
  const heroBody =
    textField(heroData, "body") ||
    "Stay informed about InnovaSci's scientific research, technologies, discoveries, and organizational milestones.";
  const primaryLabel = textField(heroData, "primary_cta_label") || "Explore Insights";
  const primaryHref = textField(heroData, "primary_cta_href") || `${MEDIA_BASE}/insights`;
  const secondaryLabel = textField(heroData, "secondary_cta_label") || "Media Resources";
  const secondaryHref = textField(heroData, "secondary_cta_href") || `${MEDIA_BASE}/press`;
  const featured = landing.featured[0] ?? null;
  const hasAnyContent = Boolean(
    featured ||
      landing.latestNews.length > 0 ||
      landing.insights.length > 0 ||
      landing.publications.length > 0 ||
      landing.updates.length > 0 ||
      landing.events.length > 0 ||
      landing.coverage.length > 0 ||
      landing.featuredResources.length > 0 ||
      landing.pressFiles.length > 0,
  );
  const newsCategories = landing.categories.filter(
    (category) => category.content_type === "news" && !category.show_in_menu,
  );
  const insightCategories = landing.categories.filter(
    (category) => category.content_type === "insight" && !category.show_in_menu,
  );
  const allItems = filtersActive
    ? searchResults
    : [...landing.latestNews, ...landing.insights, ...landing.updates, ...landing.featuredResources];

  return (
    <>
      <JsonLd data={buildMediaLandingJsonLd(allItems)} />

      <section className="bg-brand-navy text-white" aria-labelledby="media-hero-heading">
        <div className="mx-auto max-w-layout px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Media & Insights" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-brand-cyan">MEDIA & INSIGHTS</p>
          <h1 id="media-hero-heading" className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {heroHeading}
          </h1>
          <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{heroBody}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={primaryHref} className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
              {primaryLabel}
            </Link>
            <Link href={secondaryHref} className="rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
              {secondaryLabel}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <MediaSearch filters={filters} options={landing.searchOptions} />

        {!filtersActive && !hasAnyContent ? (
          <EmptyState
            title="Media & Insights content will be published soon"
            message="Published news, insights, publications, events and media resources will appear here after approval."
          />
        ) : null}

        {filtersActive ? (
          <section aria-labelledby="media-search-results-heading" className="space-y-5">
            <MediaSectionHeading
              id="media-search-results-heading"
              eyebrow="Search results"
              title={`${searchResults.length} ${searchResults.length === 1 ? "result" : "results"}`}
              description="Results include published media content and publications only."
            />
            <MediaGrid
              items={searchResults}
              emptyTitle="No matching media"
              emptyMessage="Try a different search term or clear the filters."
            />
          </section>
        ) : (
          <>
        <section aria-labelledby="media-featured-heading" className="space-y-5" hidden={!featured}>
          <MediaSectionHeading id="media-featured-heading" eyebrow="Featured story" title="Featured story" />
          {featured ? (
            <div className="grid gap-6 rounded-lg border border-line bg-white p-5 lg:grid-cols-[1.4fr_1fr] lg:p-8">
              <MediaCard item={featured} />
              <div className="flex flex-col justify-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
                  {featured.categoryName ?? "Media & Insights"}
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-ink">{featured.title}</h3>
                {featured.excerpt ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{featured.excerpt}</p> : null}
                <Link href={featured.route} className="mt-5 inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
                  Read story →
                </Link>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Media & Insights content will be published soon"
              message="Featured stories appear here after they are approved and published in the Media & Insights Management System."
            />
          )}
        </section>

        <section aria-labelledby="media-news-heading" className="space-y-5" hidden={landing.latestNews.length === 0}>
          <MediaSectionHeading id="media-news-heading" eyebrow="News & announcements" title="Latest news" description="Company and platform news authored by InnovaSci." />
          <nav aria-label="News categories" className="flex flex-wrap gap-2">
            <Link href={`${MEDIA_BASE}/news`} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep">
              All
            </Link>
            {newsCategories.map((category) => (
              <Link key={category.slug} href={`${MEDIA_BASE}/news?category=${category.slug}`} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink-muted hover:text-brand-deep">
                {category.name}
              </Link>
            ))}
          </nav>
          <MediaGrid items={landing.latestNews.slice(0, 3)} emptyTitle="No news yet" emptyMessage="News and announcements appear here once published." />
        </section>

        <section aria-labelledby="media-insights-heading" className="space-y-5" hidden={landing.insights.length === 0}>
          <MediaSectionHeading id="media-insights-heading" eyebrow="Science & technology insights" title="Science & Technology Insights" description="Technical and scientific explainers from InnovaSci researchers." />
          <div className="flex flex-wrap gap-2">
            {insightCategories.map((category) => (
              <Link key={category.slug} href={`${MEDIA_BASE}/insights?topic=${category.slug}`} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink-muted hover:text-brand-deep">
                {category.name}
              </Link>
            ))}
          </div>
          <MediaGrid items={landing.insights.slice(0, 3)} emptyTitle="No insights yet" emptyMessage="Scientific insights appear here once published." />
          <Link href={`${MEDIA_BASE}/blog`} className="inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
            Visit the blog →
          </Link>
        </section>

        <section aria-labelledby="media-publications-heading" className="space-y-5" hidden={landing.publications.length === 0}>
          <MediaSectionHeading id="media-publications-heading" eyebrow="Research & publications" title="Research & Publications" description="Publications are read from the Research Management System and shown with their media presentation." />
          {landing.publications.length === 0 ? (
            <EmptyState title="No publications yet" message="Publications appear here after they are published in the RMS." />
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {landing.publications.slice(0, 4).map((publication) => (
                <li key={publication.id}>
                  <PublicationCard publication={publication} />
                </li>
              ))}
            </ul>
          )}
          <Link href={`${MEDIA_BASE}/publications`} className="inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
            View all publications →
          </Link>
        </section>

        <section aria-labelledby="media-updates-heading" className="space-y-5" hidden={landing.updates.length === 0}>
          <MediaSectionHeading id="media-updates-heading" eyebrow="Platform & pipeline updates" title="Platform & Pipeline Updates" description="Updates link to canonical platform and pipeline records; their descriptions are never copied." />
          <MediaGrid items={landing.updates.slice(0, 3)} emptyTitle="No updates yet" emptyMessage="Platform and pipeline updates appear here once published." />
        </section>

        <section aria-labelledby="media-events-heading" className="space-y-5" hidden={landing.events.length === 0}>
          <MediaSectionHeading id="media-events-heading" eyebrow="Events" title="Events" description="Conferences, webinars, talks, exhibitions and recordings." />
          <nav aria-label="Event status" className="flex flex-wrap gap-2">
            {[
              { label: "Upcoming", href: `${MEDIA_BASE}/events?status=upcoming` },
              { label: "Live", href: `${MEDIA_BASE}/events?status=live` },
              { label: "Past", href: `${MEDIA_BASE}/events?status=past` },
              { label: "Recordings", href: `${MEDIA_BASE}/events?status=recordings` },
            ].map((tab) => (
              <Link key={tab.label} href={tab.href} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep">
                {tab.label}
              </Link>
            ))}
          </nav>
          <EventList items={landing.events.slice(0, 4)} />
        </section>

        <section aria-labelledby="media-coverage-heading" className="space-y-5" hidden={landing.coverage.length === 0}>
          <MediaSectionHeading id="media-coverage-heading" eyebrow="External coverage" title="Media Coverage" description="External organizations writing about InnovaSci. Coverage is not InnovaSci's own voice and is archived separately from news." />
          <CoverageList items={landing.coverage.slice(0, 4)} />
        </section>

        <section aria-labelledby="media-resources-heading" className="space-y-5" hidden={landing.featuredResources.length === 0 && landing.pressFiles.length === 0}>
          <MediaSectionHeading id="media-resources-heading" eyebrow="Featured media resources" title="Featured Media Resources" />
          {landing.featuredResources.length > 0 ? (
            <MediaGrid items={landing.featuredResources.slice(0, 3)} emptyTitle="No media resources yet" emptyMessage="Press and brand resources appear here once approved." />
          ) : landing.pressFiles.length > 0 ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {landing.pressFiles.slice(0, 6).map((file) => (
                <li key={`${file.id}-${file.fileId}`} className="rounded-lg border border-line bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{file.groupLabel ?? file.kit}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{file.title}</p>
                  {file.url ? (
                    <a href={file.url} className="mt-2 inline-flex text-xs font-semibold text-brand-deep underline-offset-4 hover:underline" download>
                      Download {file.fileName ?? "asset"}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No media resources yet" message="Approved press and brand assets will be published here." />
          )}
        </section>

          </>
        )}

        <section aria-labelledby="media-newsletter-heading" className="grid gap-6 rounded-lg border border-line bg-muted p-6 lg:grid-cols-[1fr_1fr] lg:p-8">
          <div>
            <MediaSectionHeading id="media-newsletter-heading" eyebrow="Newsletter" title="Media & Insights newsletter" description="Double opt-in. Confirm your email before receiving updates. Every email includes an unsubscribe link." />
          </div>
          <NewsletterForm />
        </section>

        <section aria-labelledby="media-contact-heading" className="space-y-4">
          <MediaSectionHeading id="media-contact-heading" eyebrow="Media contact" title="Media Contact" />
          {landing.contact ? (
            <div className="rounded-lg border border-line bg-white p-5">
              <p className="font-semibold text-ink">{landing.contact.label}</p>
              {landing.contact.email ? (
                <a href={`mailto:${landing.contact.email}`} className="mt-2 inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
                  {landing.contact.email}
                </a>
              ) : (
                <p className="mt-2 text-sm text-ink-muted">Media contact details will be published soon.</p>
              )}
              <Link href="/contact" className="mt-3 inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline">
                Media Contact →
              </Link>
            </div>
          ) : (
            <EmptyState title="Media contact not published" message="Media contact details are managed in the contact routing system." />
          )}
        </section>
      </div>
    </>
  );
}

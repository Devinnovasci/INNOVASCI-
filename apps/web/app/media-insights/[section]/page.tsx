import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { EventList, MediaGrid, MediaSectionHeading } from "@/components/media-cards";
import { MediaSearch } from "@/components/media-search";
import {
  MEDIA_BASE,
  getMediaEvents,
  getMediaSearch,
  getMediaSearchOptions,
  parseMediaFilters,
} from "@/lib/media";
import { buildMediaCollectionJsonLd } from "@/lib/media-seo";

export const revalidate = 300;

type SearchParams = Record<string, string | string[] | undefined>;

const SECTIONS: Record<string, { title: string; description: string; type: string }> = {
  news: {
    title: "News & Announcements",
    description: "Company and platform news authored by InnovaSci.",
    type: "",
  },
  insights: {
    title: "Science & Technology Insights",
    description: "Scientific explanations, technical deep dives and research insights.",
    type: "insight",
  },
  blog: {
    title: "Blog",
    description: "Founder, researcher, engineering and industry perspectives.",
    type: "blog",
  },
  publications: {
    title: "Research & Publications",
    description: "Peer-reviewed papers, preprints, conference papers and reports from the RMS.",
    type: "publication",
  },
  coverage: {
    title: "Media Coverage",
    description: "External organizations writing about InnovaSci. This is not InnovaSci's own voice.",
    type: "media_coverage",
  },
  events: {
    title: "Events",
    description: "Conferences, webinars, talks, exhibitions and recordings.",
    type: "event",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const meta = SECTIONS[section];
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: `${MEDIA_BASE}/${section}` },
    openGraph: { title: meta.title, description: meta.description, url: `${MEDIA_BASE}/${section}`, type: "website" },
  };
}

export default async function MediaListPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { section } = await params;
  const meta = SECTIONS[section];
  if (!meta) notFound();

  const query = await searchParams;
  const filters = parseMediaFilters(query);
  const [options, searchItems, events] = await Promise.all([
    getMediaSearchOptions(),
    section === "events"
      ? Promise.resolve([])
      : getMediaSearch({ ...filters, type: meta.type }),
    section === "events" ? getMediaEvents("") : Promise.resolve([]),
  ]);

  let items = searchItems;
  if (section === "news") {
    items = items.filter((item) => item.contentType === "news" || item.contentType === "press_release");
    if (filters.category) items = items.filter((item) => item.categorySlug === filters.category);
  }

  const filteredEvents =
    section === "events"
      ? events.filter((event) => {
          if (filters.eventStatus === "recordings") return Boolean(event.recording_url);
          if (filters.eventStatus) return event.event_status === filters.eventStatus;
          return true;
        })
      : [];

  const total = section === "events" ? filteredEvents.length : items.length;
  const path = `${MEDIA_BASE}/${section}`;

  return (
    <>
      <JsonLd data={buildMediaCollectionJsonLd(meta.title, path, items)} />

      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Media & Insights", href: MEDIA_BASE }, { label: meta.title }]} />
          <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">{meta.title}</h1>
          <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">{meta.description}</p>
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {section !== "events" ? (
          <MediaSearch action={path} filters={filters} options={options} />
        ) : null}

        {section === "news" ? (
          <nav aria-label="News categories" className="flex flex-wrap gap-2">
            <Link href={path} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep">
              All
            </Link>
            {options.topics
              .filter((topic) => ["company", "research", "technology", "platforms", "partnerships", "milestones"].includes(topic.slug))
              .map((topic) => (
                <Link key={topic.slug} href={`${path}?category=${topic.slug}`} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink-muted hover:text-brand-deep">
                  {topic.name}
                </Link>
              ))}
          </nav>
        ) : null}

        {section === "events" ? (
          <>
            <nav aria-label="Event status" className="flex flex-wrap gap-2">
              {[
                { label: "All", href: path },
                { label: "Upcoming", href: `${path}?status=upcoming` },
                { label: "Live", href: `${path}?status=live` },
                { label: "Past", href: `${path}?status=past` },
                { label: "Recordings", href: `${path}?status=recordings` },
              ].map((tab) => (
                <Link key={tab.label} href={tab.href} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep">
                  {tab.label}
                </Link>
              ))}
            </nav>
            <p className="text-sm text-ink-muted" role="status">{total} {total === 1 ? "event" : "events"}</p>
            <EventList items={filteredEvents} />
          </>
        ) : (
          <>
            <MediaSectionHeading id={`${section}-heading`} title={`${total} ${total === 1 ? "item" : "items"}`} />
            {total === 0 ? (
              <EmptyState
                title={section === "coverage" ? "No items yet" : "No published items yet"}
                message={
                  section === "coverage"
                    ? "External coverage appears here after source verification and publication."
                    : "This section is hidden until content is approved and published."
                }
                action={{ label: "View all Media & Insights", href: MEDIA_BASE }}
              />
            ) : (
              <MediaGrid items={items} emptyTitle="No items" emptyMessage="No published items match these filters." />
            )}
          </>
        )}
      </div>
    </>
  );
}

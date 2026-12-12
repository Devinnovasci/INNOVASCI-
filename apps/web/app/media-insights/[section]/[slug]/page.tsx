import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { MediaSectionHeading, RelatedEntities } from "@/components/media-cards";
import {
  COVERAGE_TYPE_LABELS,
  EVENT_TYPE_LABELS,
  MEDIA_BASE,
  getMediaContentDetail,
  getMediaPublicationDetail,
  type MediaContentDetail,
  type MediaContentType,
} from "@/lib/media";
import { buildMediaContentJsonLd, buildMediaPublicationJsonLd } from "@/lib/media-seo";

export const revalidate = 300;

type Params = { section: string; slug: string };

const CONTENT_SECTIONS: Record<string, MediaContentType[]> = {
  news: ["news", "press_release"],
  insights: ["insight"],
  blog: ["blog"],
  coverage: ["media_coverage"],
  events: ["event"],
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function bodyBlocks(body: unknown): Array<Record<string, unknown>> {
  return Array.isArray(body)
    ? body.filter((block): block is Record<string, unknown> => Boolean(block) && typeof block === "object" && !Array.isArray(block))
    : [];
}

function MediaBody({ body }: { body: unknown }) {
  const blocks = bodyBlocks(body);
  if (blocks.length === 0) return null;
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const type = typeof block.type === "string" ? block.type : "paragraph";
        const text = typeof block.text === "string" ? block.text : "";
        if (type === "heading") {
          return (
            <h2 key={index} className="text-xl font-semibold text-ink">
              {text}
            </h2>
          );
        }
        if (type === "list" && Array.isArray(block.items)) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-muted">
              {block.items.flatMap((item, itemIndex) =>
                typeof item === "string" ? [<li key={itemIndex}>{item}</li>] : [],
              )}
            </ul>
          );
        }
        if (text) {
          return (
            <p key={index} className="text-sm leading-relaxed text-ink-muted">
              {text}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section, slug } = await params;
  if (section === "publications") {
    const detail = await getMediaPublicationDetail(slug);
    if (!detail) return {};
    const publication = detail.publication;
    const title = detail.seo?.title?.trim() || publication.title || "Publication";
    const description = detail.seo?.description?.trim() || publication.media_facing_summary || publication.abstract || undefined;
    return {
      title,
      description,
      alternates: { canonical: detail.seo?.canonical_path || `${MEDIA_BASE}/publications/${slug}` },
      openGraph: { title, description, url: `${MEDIA_BASE}/publications/${slug}`, type: "article" },
    };
  }

  const types = CONTENT_SECTIONS[section];
  if (!types) return {};
  for (const type of types) {
    const detail = await getMediaContentDetail(type, slug);
    if (!detail) continue;
    const content = detail.content;
    const title = detail.seo?.title?.trim() || content.seo_title?.trim() || content.title || "Media & Insights";
    const description = detail.seo?.description?.trim() || content.seo_description?.trim() || content.excerpt || undefined;
    return {
      title,
      description,
      alternates: { canonical: detail.seo?.canonical_path || content.canonical_url || `${MEDIA_BASE}/${section}/${slug}` },
      openGraph: { title, description, url: `${MEDIA_BASE}/${section}/${slug}`, type: "article" },
    };
  }
  return {};
}

export default async function MediaDetailPage({ params }: { params: Promise<Params> }) {
  const { section, slug } = await params;

  if (section === "publications") {
    const detail = await getMediaPublicationDetail(slug);
    if (!detail) notFound();
    const publication = detail.publication;
    const authors = Array.isArray(publication.authors)
      ? (publication.authors as Array<{ id: string; name: string }>)
      : [];

    return (
      <>
        <JsonLd data={buildMediaPublicationJsonLd(detail)} />
        <section className="bg-brand-navy text-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <Breadcrumbs tone="dark" items={[
              { label: "Home", href: "/" },
              { label: "Media & Insights", href: MEDIA_BASE },
              { label: "Research & Publications", href: `${MEDIA_BASE}/publications` },
              { label: publication.title ?? "Publication" },
            ]} />
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
              {publication.publication_type?.replaceAll("_", " ")} · {publication.published_year}
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{publication.title}</h1>
            {authors.length > 0 ? <p className="mt-4 text-sm text-white/80">{authors.map((author) => author.name).join(", ")}</p> : null}
          </div>
        </section>

        <article className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-6 rounded-lg border border-line bg-white p-6 md:grid-cols-2">
            <dl className="space-y-3 text-sm">
              <div><dt className="font-semibold text-ink">Type</dt><dd className="text-ink-muted">{publication.publication_type?.replaceAll("_", " ")}</dd></div>
              <div><dt className="font-semibold text-ink">Year</dt><dd className="text-ink-muted">{publication.published_year}</dd></div>
              {publication.doi ? <div><dt className="font-semibold text-ink">DOI</dt><dd className="break-all text-ink-muted">{publication.doi}</dd></div> : null}
              {publication.department_name ? <div><dt className="font-semibold text-ink">Affiliation</dt><dd className="text-ink-muted">{publication.department_name}{publication.laboratory_name ? ` · ${publication.laboratory_name}` : ""}</dd></div> : null}
              {publication.research_area_name ? <div><dt className="font-semibold text-ink">Research area</dt><dd className="text-ink-muted">{publication.research_area_name}</dd></div> : null}
            </dl>
            <div className="space-y-3 text-sm">
              {publication.url ? (
                <a href={publication.url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-brand-deep underline-offset-4 hover:underline">
                  External publication URL →
                </a>
              ) : null}
              {detail.relatedAssets.map((asset) => (
                <a key={asset.id} href={asset.url} className="block font-semibold text-brand-deep underline-offset-4 hover:underline" download>
                  {asset.fileName ?? asset.alt ?? "Download related asset"}
                </a>
              ))}
            </div>
          </div>

          {publication.media_facing_summary ? (
            <section aria-labelledby="publication-media-summary">
              <MediaSectionHeading id="publication-media-summary" title="Media-facing summary" />
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{publication.media_facing_summary}</p>
            </section>
          ) : null}

          {publication.abstract ? (
            <section aria-labelledby="publication-abstract">
              <MediaSectionHeading id="publication-abstract" title="Abstract" />
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">{publication.abstract}</p>
            </section>
          ) : null}

          <p className="text-xs text-ink-muted">
            This page is a media view over the RMS publication record. Bibliographic fields are not copied into Media &amp; Insights.
          </p>
        </article>
      </>
    );
  }

  const types = CONTENT_SECTIONS[section];
  if (!types) notFound();
  let detail: MediaContentDetail | null = null;
  for (const type of types) {
    detail = await getMediaContentDetail(type, slug);
    if (detail) break;
  }
  if (!detail) notFound();

  const content = detail.content;
  const relations = detail.relations;
  const isCoverage = content.content_type === "media_coverage" && detail.coverage;
  const isEvent = content.content_type === "event" && detail.event;

  return (
    <>
      <JsonLd data={buildMediaContentJsonLd(detail)} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[
            { label: "Home", href: "/" },
            { label: "Media & Insights", href: MEDIA_BASE },
            { label: section, href: `${MEDIA_BASE}/${section}` },
            { label: content.title ?? "Story" },
          ]} />
          {isCoverage ? (
            <p className="mt-6 inline-flex rounded-full bg-brand-electric/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-cyan">
              External coverage
            </p>
          ) : null}
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
            {content.category_name ?? content.content_type?.replaceAll("_", " ")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{content.title}</h1>
          <p className="mt-4 text-sm text-white/80">
            {formatDate(content.published_at)}
            {content.authors && Array.isArray(content.authors) && content.authors.length > 0
              ? ` · ${(content.authors as Array<{ name?: string }>).map((author) => author.name).filter(Boolean).join(", ")}`
              : ""}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {isCoverage && detail.coverage ? (
          <div className="rounded-lg border border-line bg-muted p-5">
            <p className="text-sm font-semibold text-ink">
              {detail.coverage.source} · {detail.coverage.publication_name}
            </p>
            <p className="mt-1 text-xs uppercase tracking-wide text-ink-muted">
              {COVERAGE_TYPE_LABELS[detail.coverage.coverage_type ?? ""] ?? detail.coverage.coverage_type}
            </p>
            <a
              href={detail.coverage.external_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline"
            >
              Read the original coverage →
            </a>
            <p className="mt-3 text-xs text-ink-muted">
              External coverage is published by another organization and is not an InnovaSci statement.
            </p>
          </div>
        ) : null}

        {isEvent && detail.event ? (
          <div className="grid gap-6 rounded-lg border border-line bg-white p-6 md:grid-cols-2">
            <dl className="space-y-3 text-sm">
              <div><dt className="font-semibold text-ink">Event type</dt><dd className="text-ink-muted">{EVENT_TYPE_LABELS[detail.event.event_type ?? ""] ?? detail.event.event_type}</dd></div>
              <div><dt className="font-semibold text-ink">Date</dt><dd className="text-ink-muted">{formatDate(detail.event.starts_at)}{detail.event.ends_at ? ` – ${formatDate(detail.event.ends_at)}` : ""}</dd></div>
              {detail.event.location ? <div><dt className="font-semibold text-ink">Location</dt><dd className="text-ink-muted">{detail.event.location}</dd></div> : null}
              {detail.event.organizer ? <div><dt className="font-semibold text-ink">Organizer</dt><dd className="text-ink-muted">{detail.event.organizer}</dd></div> : null}
              {Array.isArray(detail.event.speakers) && detail.event.speakers.length > 0 ? (
                <div><dt className="font-semibold text-ink">Speakers</dt><dd className="text-ink-muted">{(detail.event.speakers as Array<{ name?: string }>).map((speaker) => speaker.name).filter(Boolean).join(", ")}</dd></div>
              ) : null}
            </dl>
            <div className="space-y-3 text-sm">
              {detail.event.registration_url ? (
                <a href={detail.event.registration_url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-brand-deep underline-offset-4 hover:underline">
                  Register →
                </a>
              ) : null}
              {detail.event.recording_url ? (
                <a href={detail.event.recording_url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-brand-deep underline-offset-4 hover:underline">
                  Watch recording →
                </a>
              ) : null}
              {detail.event.slides_resources_url ? (
                <a href={detail.event.slides_resources_url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-brand-deep underline-offset-4 hover:underline">
                  Slides and resources →
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {content.excerpt ? <p className="text-lg leading-relaxed text-ink">{content.excerpt}</p> : null}
        <MediaBody body={content.body} />
        <RelatedEntities relations={relations} />
        {relations.length === 0 ? <EmptyState title="No related entities" message="This story is not linked to a canonical platform, branch, program or pipeline yet." /> : null}

        <p className="text-xs text-ink-muted">
          <Link href={`${MEDIA_BASE}/${section}`} className="font-semibold text-brand-deep underline-offset-4 hover:underline">
            Back to {section}
          </Link>
        </p>
      </article>
    </>
  );
}

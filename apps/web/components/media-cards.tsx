import Link from "next/link";
import type {
  MediaCardItem,
  MediaCoverage,
  MediaEvent,
  MediaPublication,
  MediaRelation,
} from "@/lib/media";
import {
  COVERAGE_TYPE_LABELS,
  EVENT_TYPE_LABELS,
  MEDIA_CONTENT_TYPE_LABELS,
} from "@/lib/media";

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function MediaTypeLabel({ type }: { type: string }) {
  return <>{MEDIA_CONTENT_TYPE_LABELS[type] ?? "Media"}</>;
}

export function MediaCard({ item, compact = false }: { item: MediaCardItem; compact?: boolean }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white">
      {item.thumbnailUrl ? (
        <div className="aspect-[16/9] bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.thumbnailUrl}
            alt={item.thumbnailAlt ?? ""}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-deep">
          <span>{item.categoryName ?? MEDIA_CONTENT_TYPE_LABELS[item.contentType] ?? "Media"}</span>
          {item.source ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[0.65rem] text-ink-muted">
              External coverage
            </span>
          ) : null}
        </p>
        <h3 className={compact ? "mt-2 text-base font-semibold text-ink" : "mt-3 text-lg font-semibold text-ink"}>
          <Link href={item.route} className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
            {item.title}
          </Link>
        </h3>
        {item.excerpt ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">{item.excerpt}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-ink-muted">
          <time dateTime={item.publishedAt ?? undefined}>{formatDate(item.publishedAt)}</time>
          {item.externalUrl ? (
            <a
              href={item.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-deep underline-offset-4 hover:underline"
            >
              Read external coverage →
            </a>
          ) : (
            <Link href={item.route} className="font-semibold text-brand-deep underline-offset-4 hover:underline">
              Read more →
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function MediaGrid({ items, emptyTitle, emptyMessage }: {
  items: MediaCardItem[];
  emptyTitle: string;
  emptyMessage: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-white p-8 text-center">
        <p className="font-semibold text-ink">{emptyTitle}</p>
        <p className="mt-2 text-sm text-ink-muted">{emptyMessage}</p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-5">
      {items.map((item) => (
        <li key={`${item.kind}-${item.id}`}>
          <MediaCard item={item} />
        </li>
      ))}
    </ul>
  );
}

export function PublicationCard({ publication }: { publication: MediaPublication }) {
  const authors = Array.isArray(publication.authors)
    ? (publication.authors as Array<{ id: string; name: string }>)
    : [];
  return (
    <article className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
        {publication.publication_type?.replaceAll("_", " ") ?? "Publication"} · {publication.published_year}
      </p>
      <h3 className="mt-2 text-lg font-semibold text-ink">
        <Link href={`/media-insights/publications/${publication.slug}`} className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
          {publication.title}
        </Link>
      </h3>
      {authors.length > 0 ? (
        <p className="mt-2 text-sm text-ink-muted">{authors.map((author) => author.name).join(", ")}</p>
      ) : null}
      {publication.media_facing_summary || publication.abstract ? (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
          {publication.media_facing_summary ?? publication.abstract}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-ink-muted">
        {publication.doi ? <span>DOI: {publication.doi}</span> : null}
        {publication.department_name ? <span>{publication.department_name}</span> : null}
      </div>
    </article>
  );
}

export function CoverageList({ items }: { items: MediaCoverage[] }) {
  if (items.length === 0) {
    return <p className="rounded-lg border border-dashed border-line bg-white p-6 text-sm text-ink-muted">No items yet.</p>;
  }
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-white">
      {items.map((item) => (
        <li key={item.id} className="p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            <span className="rounded-full bg-brand-electric/10 px-2 py-0.5 text-brand-deep">External coverage</span>
            <span>{COVERAGE_TYPE_LABELS[item.coverage_type ?? ""] ?? item.coverage_type}</span>
            <span>{item.source}</span>
            <span>{item.publication_name}</span>
            <time dateTime={item.published_at ?? undefined}>{formatDate(item.published_at)}</time>
          </div>
          <h3 className="mt-2 text-base font-semibold text-ink">
            <a
              href={item.external_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
            >
              {item.title}
            </a>
          </h3>
          {item.summary ? <p className="mt-2 text-sm text-ink-muted">{item.summary}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export function EventList({ items }: { items: MediaEvent[] }) {
  if (items.length === 0) {
    return <p className="rounded-lg border border-dashed border-line bg-white p-6 text-sm text-ink-muted">No items yet.</p>;
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map((item) => {
        const speakers = Array.isArray(item.speakers)
          ? (item.speakers as Array<{ name?: string }>).map((speaker) => speaker.name).filter(Boolean)
          : [];
        return (
          <li key={item.id} className="rounded-lg border border-line bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">
              {EVENT_TYPE_LABELS[item.event_type ?? ""] ?? item.event_type} · {item.event_status}
            </p>
            <h3 className="mt-2 text-lg font-semibold text-ink">
              <Link href={`/media-insights/events/${item.slug}`} className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
                {item.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              {formatDate(item.starts_at)}
              {item.location ? ` · ${item.location}` : ""}
            </p>
            {speakers.length > 0 ? <p className="mt-1 text-sm text-ink-muted">Speakers: {speakers.join(", ")}</p> : null}
            {item.recording_url ? (
              <a
                href={item.recording_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex text-sm font-semibold text-brand-deep underline-offset-4 hover:underline"
              >
                Watch recording →
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function RelatedEntities({ relations }: { relations: MediaRelation[] }) {
  if (relations.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2" aria-label="Related entities">
      {relations.map((relation) => (
        <Link
          key={`${relation.target_type}-${relation.target_id}`}
          href={relation.route ?? "/"}
          className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep hover:border-brand-blue"
        >
          {relation.name}
        </Link>
      ))}
    </div>
  );
}

export function MediaSectionHeading({ id, eyebrow, title, description }: {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string | null;
}) {
  return (
    <div className="max-w-3xl">
      {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">{eyebrow}</p> : null}
      <h2 id={id} className="mt-2 text-2xl font-semibold text-ink">{title}</h2>
      {description ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{description}</p> : null}
    </div>
  );
}

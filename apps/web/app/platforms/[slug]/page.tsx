import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { MediaGrid } from "@/components/media-cards";
import { ViewTracker } from "@/components/view-tracker";
import { getPlatformDetail, getPlatformSlugs } from "@/lib/data";
import { emptyMediaFilters, getMediaSearch } from "@/lib/media";
import { buildPlatformJsonLd } from "@/lib/seo";
import { PLATFORM_TYPE_LABELS, RELATIONSHIP_LABELS } from "@/lib/site";

export const revalidate = 300;

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  const slugs = await getPlatformSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getPlatformDetail(slug);
  if (!detail) return { title: "Platform not found" };

  const { platform, seo, category } = detail;
  const title = seo?.title?.trim() || platform.name;
  const description =
    seo?.description?.trim() ||
    platform.short_description?.trim() ||
    platform.tagline?.trim() ||
    undefined;

  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || `/platforms/${platform.slug}` },
    openGraph: {
      title,
      description,
      url: `/platforms/${platform.slug}`,
      type: "website",
    },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
    other: category ? { "platform-category": category.name } : undefined,
  };
}

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-4">
      {text
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index} className="max-w-measure whitespace-pre-line text-sm leading-relaxed text-ink-muted">
            {paragraph}
          </p>
        ))}
    </div>
  );
}

export default async function PlatformDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const detail = await getPlatformDetail(slug);
  if (!detail) notFound();

  const { platform, category, capabilities, components, technologies, relationships, branches, pipeline } = detail;
  const relatedMedia = await getMediaSearch({ ...emptyMediaFilters(), platform: platform.id ?? "" });
  return (
    <>
      <JsonLd data={buildPlatformJsonLd(platform, category?.name ?? null)} />
      <ViewTracker slug={platform.slug} />

      <div className="border-b border-line bg-muted">
        <div className="mx-auto max-w-layout px-4 py-6 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Platforms", href: "/platforms" },
              { label: platform.name },
            ]}
          />
        </div>
      </div>

      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8">
          {category ? (
            <Link
              href={`/platforms?category=${encodeURIComponent(category.slug)}`}
              className="rounded-sm text-xs font-semibold uppercase tracking-widest text-brand-deep hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
            >
              {category.name}
            </Link>
          ) : null}
          <h1 className="mt-3 text-balance text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            {platform.name}
            {platform.acronym ? (
              <span className="ml-3 align-middle text-base font-medium text-ink-muted">
                ({platform.acronym})
              </span>
            ) : null}
          </h1>
          {platform.tagline ? (
            <p className="mt-4 max-w-measure text-lg leading-relaxed text-ink-muted">
              {platform.tagline}
            </p>
          ) : null}

          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Category</dt>
              <dd className="mt-1 font-medium text-ink">{category?.name ?? "Not assigned"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Platform type</dt>
              <dd className="mt-1 font-medium text-ink">{PLATFORM_TYPE_LABELS[platform.platform_type]}</dd>
            </div>
            {pipeline ? (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Pipelines</dt>
                <dd className="mt-1">
                  <Link
                    href={`/pipelines/${pipeline.slug}`}
                    className="rounded-sm font-semibold text-brand-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                  >
                    {pipeline.name}
                  </Link>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </header>

      <div className="mx-auto max-w-layout space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {platform.short_description?.trim() || platform.long_description?.trim() ? (
          <section aria-labelledby="platform-description-heading" className="space-y-4">
            <h2 id="platform-description-heading" className="text-xl font-semibold text-ink">
              About the platform
            </h2>
            {platform.short_description?.trim() ? (
              <p className="max-w-measure text-base leading-relaxed text-ink">
                {platform.short_description}
              </p>
            ) : null}
            {platform.long_description?.trim() ? <Paragraphs text={platform.long_description} /> : null}
          </section>
        ) : null}

        {capabilities.length > 0 ? (
          <section aria-labelledby="platform-capabilities-heading" className="space-y-4">
            <h2 id="platform-capabilities-heading" className="text-xl font-semibold text-ink">
              Capabilities
            </h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {capabilities.map((capability) => (
                <li key={capability.id} className="rounded-lg border border-line bg-white p-5">
                  <p className="font-semibold text-ink">{capability.label}</p>
                  {capability.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{capability.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {components.length > 0 ? (
          <section aria-labelledby="platform-components-heading" className="space-y-4">
            <h2 id="platform-components-heading" className="text-xl font-semibold text-ink">
              Platform sub-components
            </h2>
            <p className="text-sm text-ink-muted">
              These are components inside the platform, not separate platforms.
            </p>
            <ul className="grid gap-4 md:grid-cols-2">
              {components.map((component) => (
                <li key={component.id} className="rounded-lg border border-line bg-muted p-5">
                  <p className="font-semibold text-ink">{component.name}</p>
                  {component.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{component.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {relationships.length > 0 ? (
          <section aria-labelledby="platform-related-heading" className="space-y-4">
            <h2 id="platform-related-heading" className="text-xl font-semibold text-ink">
              Related platforms
            </h2>
            <ul className="flex flex-wrap gap-3">
              {relationships.map((relationship) => {
                const outgoing = relationship.direction === "outgoing";
                const label = relationship.label || RELATIONSHIP_LABELS[relationship.kind];
                return (
                  <li key={relationship.id}>
                    <Link
                      href={`/platforms/${relationship.other.slug}`}
                      className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      {outgoing ? (
                        <>
                          <span className="text-xs uppercase tracking-wide text-ink-muted">{label}</span>
                          <span className="font-semibold text-ink">{relationship.other.name}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold text-ink">{relationship.other.name}</span>
                          <span className="text-xs uppercase tracking-wide text-ink-muted">
                            {label} this platform
                          </span>
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {relatedMedia.length > 0 ? (
          <section aria-labelledby="platform-media-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="platform-media-heading" className="text-xl font-semibold text-ink">
                Media &amp; Insights
              </h2>
              <Link
                href={`/media-insights?platform=${encodeURIComponent(platform.id ?? "")}`}
                className="text-sm font-semibold text-brand-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
              >
                View all media →
              </Link>
            </div>
            <MediaGrid
              items={relatedMedia.slice(0, 4)}
              emptyTitle="No related media"
              emptyMessage="Media linked to this platform will appear here after publication."
            />
          </section>
        ) : null}

        {technologies.length > 0 ? (
          <section aria-labelledby="platform-technologies-heading" className="space-y-4">
            <h2 id="platform-technologies-heading" className="text-xl font-semibold text-ink">
              Related technologies
            </h2>
            <ul className="flex flex-wrap gap-3">
              {technologies.map((technology) => (
                <li key={technology.id}>
                  {technology.url ? (
                    <a
                      href={technology.url}
                      className="inline-flex rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-brand-deep hover:border-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      {technology.label}
                    </a>
                  ) : (
                    <span className="inline-flex rounded-full border border-line bg-muted px-4 py-2 text-sm font-medium text-ink">
                      {technology.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {branches.length > 0 ? (
          <section aria-labelledby="platform-branches-heading" className="space-y-4">
            <h2 id="platform-branches-heading" className="text-xl font-semibold text-ink">
              Related branches
            </h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {branches.map((branch) => {
                const external = branch.destination_type === "EXTERNAL";
                const href = external ? branch.external_url ?? "#" : branch.internal_route ?? "#";
                const newTab = external && branch.launch_behavior === "new_tab";
                return (
                  <li key={branch.id} className="rounded-lg border border-line bg-white p-5">
                    <Link
                      href={href}
                      target={newTab ? "_blank" : undefined}
                      rel={newTab ? "noopener noreferrer" : undefined}
                      className="rounded-sm font-semibold text-ink hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      {branch.name}
                      {external ? " ↗" : " →"}
                    </Link>
                    {branch.tagline ? (
                      <p className="mt-2 text-sm text-ink-muted">{branch.tagline}</p>
                    ) : null}
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-deep">
                      {branch.cta_label || (external ? "Open platform" : "Explore branch")}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <p className="text-sm text-ink-muted">
          <Link href="/platforms" className="font-semibold text-brand-deep underline-offset-4 hover:underline">
            ← All platforms
          </Link>
        </p>
      </div>
    </>
  );
}

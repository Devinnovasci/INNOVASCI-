import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { MediaSectionHeading } from "@/components/media-cards";
import { MEDIA_BASE, getMediaPressResources } from "@/lib/media";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Press & Media Kit",
  description: "Company information, leadership profiles, official logos, approved images and media resources for journalists.",
  alternates: { canonical: `${MEDIA_BASE}/press` },
};

const CANONICAL_LINKS = [
  { label: "About InnovaSci", href: "/about" },
  { label: "Platforms", href: "/platforms" },
  { label: "Research", href: "/research" },
  { label: "Pipelines", href: "/pipelines" },
  { label: "Leadership", href: "/about" },
];

export default async function PressKitPage() {
  const files = await getMediaPressResources();
  const press = files.filter((file) => file.kit === "press");
  const groups = new Map<string, typeof press>();
  for (const file of press) {
    const key = file.groupLabel ?? file.title;
    const list = groups.get(key) ?? [];
    list.push(file);
    groups.set(key, list);
  }

  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Media & Insights", href: MEDIA_BASE }, { label: "Press & Media Kit" }]} />
          <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">Press &amp; Media Kit</h1>
          <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">
            Company-information resources for journalists and media. Canonical company and research pages are linked, not duplicated.
          </p>
          <a href="/api/media/press-bundle?kit=press" className="mt-6 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">
            Download all approved press files
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <section aria-labelledby="press-canonical-heading" className="space-y-4">
          <MediaSectionHeading id="press-canonical-heading" eyebrow="Company information" title="Canonical company pages" description="These links point to the single source of truth for each topic." />
          <ul className="flex flex-wrap gap-2">
            {CANONICAL_LINKS.map((link) => (
              <li key={`${link.label}-${link.href}`}>
                <Link href={link.href} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-brand-deep hover:border-brand-blue">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {press.length === 0 ? (
          <EmptyState title="No press files yet" message="Approved press resources appear here after publication." />
        ) : (
          [...groups.entries()].map(([group, groupFiles]) => (
            <section key={group} aria-labelledby={`press-${group.replaceAll(/\W+/g, "-").toLowerCase()}`} className="space-y-4">
              <h2 id={`press-${group.replaceAll(/\W+/g, "-").toLowerCase()}`} className="text-xl font-semibold text-ink">{group}</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {groupFiles.map((file) => (
                  <li key={`${file.id}-${file.fileId}`} className="rounded-lg border border-line bg-white p-4">
                    <p className="text-sm font-semibold text-ink">{file.title}</p>
                    {file.url ? (
                      <a href={file.url} className="mt-2 inline-flex text-xs font-semibold text-brand-deep underline-offset-4 hover:underline" download>
                        Download {file.fileName ?? "asset"}
                      </a>
                    ) : (
                      <p className="mt-2 text-xs text-ink-muted">Signed download available after approval.</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}

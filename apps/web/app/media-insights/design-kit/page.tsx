import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { MediaSectionHeading } from "@/components/media-cards";
import { MEDIA_BASE, getMediaPressResources } from "@/lib/media";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Brand & Design Kit",
  description: "Approved InnovaSci logo system, brand guidelines, typography, colours, iconography and design templates.",
  alternates: { canonical: `${MEDIA_BASE}/design-kit` },
};

const SYSTEM_GROUPS = [
  "Logo System",
  "Brand Guidelines",
  "Design Resources",
];

export default async function DesignKitPage() {
  const files = await getMediaPressResources();
  const design = files.filter((file) => file.kit === "design");
  const groups = new Map<string, typeof design>();
  for (const group of SYSTEM_GROUPS) groups.set(group, []);
  for (const file of design) {
    const key = file.groupLabel ?? "Design Resources";
    const list = groups.get(key) ?? [];
    list.push(file);
    groups.set(key, list);
  }

  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-layout px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Media & Insights", href: MEDIA_BASE }, { label: "Brand & Design Kit" }]} />
          <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">Brand &amp; Design Kit</h1>
          <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">
            Approved InnovaSci visual assets. Brand colours, typography and logo usage follow the foundation design system.
          </p>
          <a href="/api/media/press-bundle?kit=design" className="mt-6 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">
            Download all approved design files
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-layout space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <section aria-labelledby="design-tokens-heading" className="space-y-4">
          <MediaSectionHeading id="design-tokens-heading" eyebrow="Brand guidelines" title="Foundation palette" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Purple", "#780AFA"],
              ["Blue", "#067FF2"],
              ["Deep Blue", "#035DF7"],
              ["Cyan", "#03C9CA"],
              ["Electric Blue", "#3A31F8"],
              ["Dark Navy", "#102A72"],
            ].map(([name, value]) => (
              <li key={value} className="rounded-lg border border-line bg-white p-4">
                <span className="block h-12 w-full rounded" style={{ backgroundColor: value }} aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-ink">{name}</p>
                <p className="text-xs text-ink-muted">{value}</p>
              </li>
            ))}
          </ul>
        </section>

        {design.length === 0 ? (
          <EmptyState title="No design files yet" message="Approved brand and design assets appear here after publication." />
        ) : (
          [...groups.entries()].map(([group, groupFiles]) => (
            <section key={group} aria-labelledby={`design-${group.replaceAll(/\W+/g, "-").toLowerCase()}`} className="space-y-4">
              <h2 id={`design-${group.replaceAll(/\W+/g, "-").toLowerCase()}`} className="text-xl font-semibold text-ink">{group}</h2>
              {groupFiles.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line bg-white p-5 text-sm text-ink-muted">No approved assets in this group yet.</p>
              ) : (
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
              )}
            </section>
          ))
        )}
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { BranchCategorySection } from "@/components/branch-category-section";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { getBranchesPage } from "@/lib/branches";
import { buildBranchesCollectionJsonLd } from "@/lib/seo";

export const revalidate = 300;

function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function textField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

type CtaLink = { label: string; href: string };

function ctaLinks(data: Record<string, unknown>): CtaLink[] {
  const value = data.links;
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const record = entry as Record<string, unknown>;
    const label = typeof record.label === "string" ? record.label.trim() : "";
    const href = typeof record.href === "string" ? record.href.trim() : "";
    if (!label || !href || (!href.startsWith("/") && !href.startsWith("https://"))) return [];
    return [{ label, href }];
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getBranchesPage();
  const title = seo?.title?.trim() || page?.title || "Branches";
  const description = seo?.description?.trim() || undefined;

  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || "/branches" },
    openGraph: { title, description, url: "/branches", type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function BranchesPage() {
  const { page, sections, groups, branches } = await getBranchesPage();
  const heroSection = sections.find(
    (section) => section.type === "hero" && section.status === "published",
  );
  const heroData = sectionData(heroSection?.data);
  const heroEyebrow = textField(heroData, "eyebrow") || "BRANCHES";
  const heroHeading = textField(heroData, "heading") || page?.title || "Branches";
  const heroBody = textField(heroData, "body");

  const ctaSection = sections.find(
    (section) => section.type === "cta" && section.status === "published",
  );
  const ctaData = sectionData(ctaSection?.data);
  const links = ctaLinks(ctaData);

  return (
    <>
      <JsonLd data={buildBranchesCollectionJsonLd(groups)} />

      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Branches" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
            {heroEyebrow}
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
        {branches.length === 0 ? (
          <EmptyState
            title="Branches will be published soon"
            message="Our education, research and technology branches appear here once they are approved and published in BPMS."
          />
        ) : (
          groups.map((group) => <BranchCategorySection key={group.id} group={group} />)
        )}

        {ctaSection ? (
          <section className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-12 text-white sm:px-10">
            <h2 className="text-2xl font-semibold">{textField(ctaData, "heading")}</h2>
            {textField(ctaData, "body") ? (
              <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">
                {textField(ctaData, "body")}
              </p>
            ) : null}
            {links.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-3">
                {links.map((link) => (
                  <li key={`${link.label}-${link.href}`}>
                    {link.href.startsWith("/") ? (
                      <Link
                        href={link.href}
                        className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
                      >
                        {link.label} <span aria-hidden="true">↗</span>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>
    </>
  );
}

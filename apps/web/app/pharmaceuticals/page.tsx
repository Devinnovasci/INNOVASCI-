import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { BranchPageFrame, BranchSidebar, EntityList, LifecycleLanes } from "@/components/branch-site";
import { buildBranchPageJsonLd } from "@/lib/seo";
import { getBranchPageData, getPharmaAssets, getPharmaLifecycle } from "@/lib/branch-sites";

export const revalidate = 300;

const ROUTE = "/pharmaceuticals";

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getBranchPageData("innova-sci-pharmaceuticals", ROUTE);
  const title = seo?.title?.trim() || page?.title || "Pharmaceuticals";
  const description = seo?.description?.trim() || undefined;
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || ROUTE },
    openGraph: { title, description, url: ROUTE, type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PharmaceuticalsPage() {
  const { site, page, sections, nav } = await getBranchPageData("innova-sci-pharmaceuticals", ROUTE);
  if (!site || !page) notFound();

  const [assets, lifecycle] = await Promise.all([getPharmaAssets(), getPharmaLifecycle()]);

  return (
    <>
      <JsonLd
        data={buildBranchPageJsonLd({
          name: page.title,
          description: site.shortDescription ?? site.tagline,
          route: ROUTE,
          parentName: site.name,
          parentRoute: site.internalRoute ?? "/branches",
        })}
      />
      <BranchPageFrame
      site={site}
      page={page}
      sections={sections}
      nav={nav}
      currentRoute={ROUTE}
      aside={<BranchSidebar site={site} note="Pipeline assets appear only after their stage is confirmed and the asset is approved." />}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold text-ink">Lifecycle</h2>
          <Link href="/pharmaceuticals/pipeline" className="text-sm font-semibold text-brand-deep hover:text-brand-electric">
            View pipeline →
          </Link>
        </div>
        <LifecycleLanes stages={lifecycle} />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-ink">Pipeline</h2>
        <EntityList
          items={assets.slice(0, 6).map((asset) => ({
            id: asset.id,
            href: `/pharmaceuticals/pipeline/${asset.slug}`,
            title: asset.name,
            meta: [asset.therapeuticArea, asset.confirmedStage].filter(Boolean).join(" · ") || null,
            summary: asset.indication,
          }))}
          emptyTitle="No published pipeline assets yet"
          emptyMessage="Assets appear here only after their development stage and public record are confirmed."
        />
      </section>
      </BranchPageFrame>
    </>
  );
}

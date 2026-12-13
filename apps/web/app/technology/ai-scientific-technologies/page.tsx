import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { BranchPageFrame, BranchSidebar, EntityList, LifecycleLanes } from "@/components/branch-site";
import { buildBranchPageJsonLd } from "@/lib/seo";
import { getBranchPageData, getIaistLifecycle, getIaistLines, getIaistProducts } from "@/lib/branch-sites";

export const revalidate = 300;

const ROUTE = "/technology/ai-scientific-technologies";

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getBranchPageData("innova-sci-ai-scientific-technologies", ROUTE);
  const title = seo?.title?.trim() || page?.title || "AI & Scientific Technologies";
  const description = seo?.description?.trim() || undefined;
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || ROUTE },
    openGraph: { title, description, url: ROUTE, type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function IaistPage() {
  const { site, page, sections, nav } = await getBranchPageData("innova-sci-ai-scientific-technologies", ROUTE);
  if (!site || !page) notFound();

  const [lines, products, lifecycle] = await Promise.all([
    getIaistLines(),
    getIaistProducts(),
    getIaistLifecycle(),
  ]);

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
      aside={<BranchSidebar site={site} note="Products, certifications and service terms appear only after confirmation. Research happens at the Institute." />}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold text-ink">Product lines</h2>
          <Link href={`${ROUTE}/products`} className="text-sm font-semibold text-brand-deep hover:text-brand-electric">
            View products →
          </Link>
        </div>
        <EntityList
          items={lines.map((line) => ({
            id: String(line.id),
            href: `${ROUTE}/products/${String(line.slug)}`,
            title: String(line.name),
            meta: line.origin_label ? `Technology Laboratory origin: ${String(line.origin_label)}` : null,
            summary: line.description ? String(line.description) : null,
          }))}
          emptyTitle="Product lines will be published when confirmed"
          emptyMessage="The three baseline product lines are seeded as drafts until a Super Admin publishes them."
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-ink">Lab to market</h2>
        <LifecycleLanes stages={lifecycle} />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-ink">Featured products</h2>
        <EntityList
          items={products.slice(0, 6).map((product) => ({
            id: String(product.id),
            href: `${ROUTE}/products/${String(product.line_slug)}/${String(product.slug)}`,
            title: String(product.name),
            meta: product.confirmed_stage ? String(product.confirmed_stage) : null,
            summary: product.summary ? String(product.summary) : null,
          }))}
          emptyTitle="No published products yet"
          emptyMessage="Products appear only after a confirmed stage, origin handoff and approved record."
        />
      </section>
      </BranchPageFrame>
    </>
  );
}

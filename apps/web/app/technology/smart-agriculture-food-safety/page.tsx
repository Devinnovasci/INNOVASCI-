import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { BranchPageFrame, BranchSidebar, EntityList, LifecycleLanes } from "@/components/branch-site";
import { buildBranchPageJsonLd } from "@/lib/seo";
import { getBranchPageData, getSafsCategories, getSafsLifecycle, getSafsProducts } from "@/lib/branch-sites";

export const revalidate = 300;

const ROUTE = "/technology/smart-agriculture-food-safety";

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getBranchPageData("innova-sci-smart-agriculture-food-safety", ROUTE);
  const title = seo?.title?.trim() || page?.title || "Smart Agriculture & Food Safety";
  const description = seo?.description?.trim() || undefined;
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || ROUTE },
    openGraph: { title, description, url: ROUTE, type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function SafsPage() {
  const { site, page, sections, nav } = await getBranchPageData(
    "innova-sci-smart-agriculture-food-safety",
    ROUTE,
  );
  if (!site || !page) notFound();

  const [categories, products, lifecycle] = await Promise.all([
    getSafsCategories(),
    getSafsProducts(),
    getSafsLifecycle(),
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
      aside={<BranchSidebar site={site} note="Products and testing arrangements appear only when confirmed. No placeholder product or approval is shown." />}
    >
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-ink">Lifecycle</h2>
        <LifecycleLanes stages={lifecycle} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold text-ink">Portfolio</h2>
          <Link href="/technology/smart-agriculture-food-safety/portfolio" className="text-sm font-semibold text-brand-deep hover:text-brand-electric">
            Explore portfolio →
          </Link>
        </div>
        <EntityList
          items={categories.slice(0, 6).map((category) => ({
            id: String(category.id),
            href: `${ROUTE}/portfolio/${String(category.slug)}`,
            title: String(category.name),
            summary: category.description ? String(category.description) : null,
          }))}
          emptyTitle="Portfolio categories will be published when confirmed"
          emptyMessage="Category labels are seeded as drafts until a Super Admin publishes them."
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-ink">Products</h2>
        <EntityList
          items={products.slice(0, 6).map((product) => ({
            id: String(product.id),
            href: `${ROUTE}/products/${String(product.slug)}`,
            title: String(product.name),
            meta: product.confirmed_stage ? String(product.confirmed_stage) : null,
            summary: product.description ? String(product.description) : null,
          }))}
          emptyTitle="No published products yet"
          emptyMessage="Products appear only after their stage and public record are confirmed."
        />
      </section>
      </BranchPageFrame>
    </>
  );
}

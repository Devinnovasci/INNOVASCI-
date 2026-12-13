import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchPageFrame, BranchSidebar, DetailFacts, EntityList, TopicGrid } from "@/components/branch-site";
import {
  getBranchPageData,
  getSafsCategories,
  getSafsHandoffs,
  getSafsProduct,
  getSafsProducts,
  getSafsTopics,
} from "@/lib/branch-sites";

export const revalidate = 300;

const BRANCH_SLUG = "innova-sci-smart-agriculture-food-safety";
const BASE = "/technology/smart-agriculture-food-safety";

const TOPIC_SECTIONS: Record<string, string> = {
  "product-development": "product_development",
  "production-processing": "production_processing",
  "quality-food-safety": "quality_food_safety",
  "regulatory-compliance": "regulatory_compliance",
  "market-access": "market_access",
  commercialization: "commercialization",
  "supply-chain": "supply_chain",
  "farmers-customers": "farmers_customers",
  "product-stewardship": "product_stewardship",
  sustainability: "sustainability",
};

type Params = { section: string[] };

function routeFrom(section: string[]): string {
  return `${BASE}/${section.join("/")}`;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const route = routeFrom(section);
  const { page, seo } = await getBranchPageData(BRANCH_SLUG, route);
  const title = seo?.title?.trim() || page?.title || section.at(-1)?.replace(/-/g, " ") || "Smart Agriculture & Food Safety";
  return {
    title,
    description: seo?.description?.trim() || undefined,
    alternates: { canonical: seo?.canonical_path || route },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function SafsSectionPage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const route = routeFrom(section);
  const [first, second] = section;

  if (first === "portfolio" && second) {
    const categories = await getSafsCategories();
    const category = categories.find((entry) => entry.slug === second);
    if (!category) notFound();
    const products = await getSafsProducts(second);
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(category.name) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="A category is a label, not evidence that a product exists." />}
      >
        {category.description ? <p className="max-w-measure text-base text-ink-muted">{String(category.description)}</p> : null}
        <EntityList
          items={products.map((product) => ({
            id: String(product.id),
            href: `${BASE}/products/${String(product.slug)}`,
            title: String(product.name),
            meta: product.confirmed_stage ? String(product.confirmed_stage) : null,
            summary: product.description ? String(product.description) : null,
          }))}
          emptyTitle="No published products in this category yet"
          emptyMessage="Products appear only after their stage and public record are confirmed."
        />
        <Link href={`${BASE}/portfolio`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to portfolio
        </Link>
      </BranchPageFrame>
    );
  }

  if (first === "products" && second) {
    const product = await getSafsProduct(second);
    if (!product) notFound();
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(product.name) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Only approved product and safety information is shown." />}
      >
        <DetailFacts
          facts={[
            { label: "Category", value: product.category_name ? String(product.category_name) : null },
            { label: "Confirmed stage", value: product.confirmed_stage ? String(product.confirmed_stage) : null },
            { label: "Commercial confirmation", value: product.commercial_confirmed_at ? String(product.commercial_confirmed_at) : null },
          ]}
        />
        {product.description ? (
          <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{String(product.description)}</p>
        ) : null}
        <Link href={`${BASE}/products`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to products
        </Link>
      </BranchPageFrame>
    );
  }

  const { site, page, sections, nav } = await getBranchPageData(BRANCH_SLUG, route);
  if (!site || !page) notFound();

  let body: React.ReactNode = null;
  if (first === "portfolio") {
    const categories = await getSafsCategories();
    body = (
      <EntityList
        items={categories.map((category) => ({
          id: String(category.id),
          href: `${BASE}/portfolio/${String(category.slug)}`,
          title: String(category.name),
          summary: category.description ? String(category.description) : null,
        }))}
        emptyTitle="Portfolio categories will be published when confirmed"
        emptyMessage="Category labels are seeded as drafts until a Super Admin publishes them."
      />
    );
  } else if (first === "products") {
    const products = await getSafsProducts();
    body = (
      <EntityList
        items={products.map((product) => ({
          id: String(product.id),
          href: `${BASE}/products/${String(product.slug)}`,
          title: String(product.name),
          meta: product.confirmed_stage ? String(product.confirmed_stage) : null,
          summary: product.description ? String(product.description) : null,
        }))}
        emptyTitle="No published products yet"
        emptyMessage="Products appear only after their stage and public record are confirmed."
      />
    );
  } else if (first === "partnerships" || first === "rd-innovation") {
    const handoffs = await getSafsHandoffs();
    body = (
      <div className="space-y-8">
        <EntityList
          items={handoffs.map((handoff) => ({
            id: String(handoff.id),
            href: handoff.source_project_slug ? `/research/iird/projects/${String(handoff.source_project_slug)}` : "/research/iird/projects",
            title: String(handoff.source_project_name),
            meta: [handoff.handoff_route, handoff.receiving_entity].filter(Boolean).map(String).join(" · ") || null,
            summary: handoff.summary ? String(handoff.summary) : null,
          }))}
          emptyTitle="No approved development handoffs yet"
          emptyMessage="Named partners and handoffs appear only after approval and public consent."
        />
        <p className="rounded-lg border border-line bg-muted p-6 text-sm text-ink-muted">
          The Institute research record is the source of truth for research-to-product translation.{" "}
          <Link href="/research/iird" className="font-semibold text-brand-deep hover:text-brand-electric">
            Visit IIR&amp;D →
          </Link>
        </p>
      </div>
    );
  } else if (first && TOPIC_SECTIONS[first]) {
    const topics = await getSafsTopics(TOPIC_SECTIONS[first]);
    body = (
      <TopicGrid
        topics={topics}
        emptyTitle="Topics will be published when confirmed"
        emptyMessage="This section has no published topic labels yet."
      />
    );
  }

  return (
    <BranchPageFrame
      site={site}
      page={page}
      sections={sections}
      nav={nav}
      currentRoute={route}
      aside={<BranchSidebar site={site} />}
    >
      {body}
    </BranchPageFrame>
  );
}

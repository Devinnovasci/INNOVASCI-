import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchPageFrame, BranchSidebar, DetailFacts, EntityList, LifecycleLanes, TopicGrid } from "@/components/branch-site";
import {
  getBranchPageData,
  getIaistHandoffs,
  getIaistLifecycle,
  getIaistLine,
  getIaistLines,
  getIaistOrgUnits,
  getIaistProduct,
  getIaistProducts,
  getIaistTopics,
} from "@/lib/branch-sites";

export const revalidate = 300;

const BRANCH_SLUG = "innova-sci-ai-scientific-technologies";
const BASE = "/technology/ai-scientific-technologies";

const TOPIC_SECTIONS: Record<string, string> = {
  "quality-certification": "quality_certification",
  "manufacturing-supply-chain": "manufacturing_supply_chain",
  partners: "partners",
  "service-support": "service_support",
  sustainability: "sustainability",
  licensing: "licensing",
  "lab-to-market": "lab_to_market",
};

type Params = { section: string[] };

function routeFrom(section: string[]): string {
  return `${BASE}/${section.join("/")}`;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const route = routeFrom(section);
  const { page, seo } = await getBranchPageData(BRANCH_SLUG, route);
  const title = seo?.title?.trim() || page?.title || section.at(-1)?.replace(/-/g, " ") || "AI & Scientific Technologies";
  return {
    title,
    description: seo?.description?.trim() || undefined,
    alternates: { canonical: seo?.canonical_path || route },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function IaistSectionPage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const route = routeFrom(section);
  const [first, second, third] = section;

  if (first === "products" && second && third) {
    const product = await getIaistProduct(second, third);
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
        aside={<BranchSidebar site={site} note="Specifications, certifications and service terms appear only when evidence is published." />}
      >
        <DetailFacts
          facts={[
            { label: "Product line", value: product.line_name ? String(product.line_name) : null },
            { label: "Confirmed stage", value: product.confirmed_stage ? String(product.confirmed_stage) : null },
            { label: "Origin handoff", value: product.handoff_title ? String(product.handoff_title) : null },
            { label: "Availability", value: product.availability ? String(product.availability) : null },
          ]}
        />
        {product.summary ? (
          <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{String(product.summary)}</p>
        ) : null}
        <Link href={`${BASE}/products/${second}`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to line
        </Link>
      </BranchPageFrame>
    );
  }

  if (first === "products" && second) {
    const line = await getIaistLine(second);
    if (!line) notFound();
    const [products, lifecycle, { site, nav }] = await Promise.all([
      getIaistProducts(second),
      getIaistLifecycle(second),
      getBranchPageData(BRANCH_SLUG, route),
    ]);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: String(line.name) }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="A product line is a portfolio label. Product claims require their own confirmed record." />}
      >
        <DetailFacts
          facts={[
            { label: "Technology Laboratory origin", value: line.origin_label ? String(line.origin_label) : null },
            { label: "Baseline line", value: line.is_baseline ? "Yes" : "No" },
          ]}
        />
        {line.description ? <p className="max-w-measure text-base text-ink-muted">{String(line.description)}</p> : null}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-ink">Lifecycle</h2>
          <LifecycleLanes stages={lifecycle} />
        </section>
        <EntityList
          items={products.map((product) => ({
            id: String(product.id),
            href: `${BASE}/products/${second}/${String(product.slug)}`,
            title: String(product.name),
            meta: product.confirmed_stage ? String(product.confirmed_stage) : null,
            summary: product.summary ? String(product.summary) : null,
          }))}
          emptyTitle="No published products in this line yet"
          emptyMessage="Products appear only after a confirmed stage, origin handoff and approved record."
        />
        <Link href={`${BASE}/products`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to product lines
        </Link>
      </BranchPageFrame>
    );
  }

  const { site, page, sections, nav } = await getBranchPageData(BRANCH_SLUG, route);
  if (!site || !page) notFound();

  let body: React.ReactNode = null;
  if (first === "products") {
    const lines = await getIaistLines();
    body = (
      <EntityList
        items={lines.map((line) => ({
          id: String(line.id),
          href: `${BASE}/products/${String(line.slug)}`,
          title: String(line.name),
          meta: line.origin_label ? `Origin: ${String(line.origin_label)}` : null,
          summary: line.description ? String(line.description) : null,
        }))}
        emptyTitle="Product lines will be published when confirmed"
        emptyMessage="The three baseline product lines are seeded as drafts until a Super Admin publishes them."
      />
    );
  } else if (first === "about") {
    const units = await getIaistOrgUnits();
    body = units.length > 0 ? (
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {units.map((unit) => (
          <li key={String(unit.id)} className="rounded-lg border border-line bg-white p-5">
            <p className="font-semibold text-ink">{String(unit.name)}</p>
            {unit.description ? <p className="mt-2 text-sm text-ink-muted">{String(unit.description)}</p> : null}
          </li>
        ))}
      </ul>
    ) : null;
  } else if (first === "markets") {
    const lines = await getIaistLines();
    body = (
      <EntityList
        items={lines.map((line) => ({
          id: String(line.id),
          href: `${BASE}/products/${String(line.slug)}`,
          title: String(line.name),
          summary: line.description ? String(line.description) : null,
        }))}
        emptyTitle="Markets will be published when confirmed"
        emptyMessage="Per-line markets and applications are seeded as labels until confirmed."
      />
    );
  } else if (first === "resources") {
    body = (
      <div className="rounded-lg border border-line bg-muted p-6 text-sm text-ink-muted">
        <p className="font-semibold text-ink">Datasheets, certificates, safety documents and manuals</p>
        <p className="mt-2">Resources appear only when a clean media file is published. No embed or iframe is used.</p>
      </div>
    );
  } else if (first === "research-interface") {
    const handoffs = await getIaistHandoffs();
    body = (
      <div className="space-y-8">
        <EntityList
          items={handoffs.map((handoff) => ({
            id: String(handoff.id),
            href: `${BASE}/research-interface`,
            title: String(handoff.title),
            meta: handoff.source_project_name ? `Source: ${String(handoff.source_project_name)}` : "Accepted handoff",
            summary: handoff.summary ? String(handoff.summary) : null,
          }))}
          emptyTitle="No accepted technology handoffs yet"
          emptyMessage="Handoffs appear only after the Technology Laboratory accepts them."
        />
        <p className="rounded-lg border border-line bg-muted p-6 text-sm text-ink-muted">
          The Technology Laboratory originates materials and device work. Product engineering, certification and service happen here.{" "}
          <Link href="/research/iird" className="font-semibold text-brand-deep hover:text-brand-electric">
            Visit IIR&amp;D →
          </Link>
        </p>
      </div>
    );
  } else if (first && TOPIC_SECTIONS[first]) {
    const topics = await getIaistTopics(TOPIC_SECTIONS[first]);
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

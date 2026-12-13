import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BranchPageFrame, BranchSidebar, DetailFacts, EntityList, TopicGrid } from "@/components/branch-site";
import {
  getBranchPageData,
  getPharmaAsset,
  getPharmaAssets,
  getPharmaDepartments,
  getPharmaMilestones,
  getPharmaPartnerships,
  getPharmaProduct,
  getPharmaProducts,
  getPharmaTopics,
} from "@/lib/branch-sites";

export const revalidate = 300;

const BRANCH_SLUG = "innova-sci-pharmaceuticals";
const BASE = "/pharmaceuticals";

const TOPIC_SECTIONS: Record<string, string> = {
  development: "development",
  regulatory: "regulatory",
  "cmc-manufacturing": "cmc_manufacturing",
  quality: "quality",
  "medical-affairs": "medical_affairs",
  "drug-safety": "drug_safety",
  "market-access": "market_access",
  commercialization: "commercialization",
  "business-development": "business_development",
  "research-collaboration": "research_collaboration",
  "patients-healthcare": "patients_healthcare",
};

type Params = { section: string[] };

function routeFrom(section: string[]): string {
  return `${BASE}/${section.join("/")}`;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const route = routeFrom(section);
  const { page, seo } = await getBranchPageData(BRANCH_SLUG, route);
  const title = seo?.title?.trim() || page?.title || section.at(-1)?.replace(/-/g, " ") || "Pharmaceuticals";
  return {
    title,
    description: seo?.description?.trim() || undefined,
    alternates: { canonical: seo?.canonical_path || route },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PharmaceuticalSectionPage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const route = routeFrom(section);
  const [first, second] = section;

  if (first === "pipeline" && second) {
    const asset = await getPharmaAsset(second);
    if (!asset) notFound();
    const [milestones, { site, nav }] = await Promise.all([
      getPharmaMilestones(asset.id),
      getBranchPageData(BRANCH_SLUG, route),
    ]);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: asset.name }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Only a confirmed development stage is shown. No efficacy or approval claim is implied." />}
      >
        <DetailFacts
          facts={[
            { label: "Therapeutic area", value: asset.therapeuticArea },
            { label: "Modality", value: asset.modality },
            { label: "Target", value: asset.target },
            { label: "Indication", value: asset.indication },
            { label: "Confirmed stage", value: asset.confirmedStage },
            { label: "Provenance", value: asset.provenance?.replace(/_/g, " ") },
          ]}
        />
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-ink">Regulatory milestones</h2>
          {milestones.length === 0 ? (
            <p className="text-sm text-ink-muted">No published regulatory milestones yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
                  <tr><th className="p-3">Milestone</th><th className="p-3">Authority</th><th className="p-3">Status</th><th className="p-3">Date</th></tr>
                </thead>
                <tbody>
                  {milestones.map((milestone) => (
                    <tr key={String(milestone.id)} className="border-t border-line">
                      <td className="p-3">{String(milestone.milestone_type)}</td>
                      <td className="p-3">{String(milestone.authority)}</td>
                      <td className="p-3">{String(milestone.milestone_status).replace(/_/g, " ")}</td>
                      <td className="p-3 text-ink-muted">{milestone.milestone_date ? String(milestone.milestone_date) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <Link href={`${BASE}/pipeline`} className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric">
          ← Back to pipeline
        </Link>
      </BranchPageFrame>
    );
  }

  if (first === "products" && second) {
    const product = await getPharmaProduct(second);
    if (!product) notFound();
    const { site, nav } = await getBranchPageData(BRANCH_SLUG, route);
    if (!site) notFound();
    return (
      <BranchPageFrame
        site={site}
        page={{ title: product.name }}
        sections={[]}
        nav={nav}
        currentRoute={route}
        aside={<BranchSidebar site={site} note="Patient and healthcare content is published only after plain-language and medical review." />}
      >
        <DetailFacts
          facts={[
            { label: "Indication", value: product.indication },
            { label: "Confirmed stage", value: product.confirmedStage },
            { label: "Commercial confirmation", value: product.commercialConfirmedAt },
          ]}
        />
        {product.developmentHistory ? (
          <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{product.developmentHistory}</p>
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

  if (first === "pipeline") {
    const assets = await getPharmaAssets();
    body = (
      <EntityList
        items={assets.map((asset) => ({
          id: asset.id,
          href: `${BASE}/pipeline/${asset.slug}`,
          title: asset.name,
          meta: [asset.therapeuticArea, asset.confirmedStage].filter(Boolean).join(" · ") || null,
          summary: asset.indication,
        }))}
        emptyTitle="No published pipeline assets yet"
        emptyMessage="Assets appear only after their development stage and public record are confirmed."
      />
    );
  } else if (first === "products") {
    const products = await getPharmaProducts();
    body = (
      <EntityList
        items={products.map((product) => ({
          id: product.id,
          href: `${BASE}/products/${product.slug}`,
          title: product.name,
          meta: product.confirmedStage,
          summary: product.indication,
        }))}
        emptyTitle="No published products yet"
        emptyMessage="Commercial products appear only after commercial status and claims are confirmed."
      />
    );
  } else if (first === "about") {
    const departments = await getPharmaDepartments();
    body = departments.length > 0 ? (
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((department) => (
          <li key={String(department.id)} className="rounded-lg border border-line bg-white p-5">
            <p className="font-semibold text-ink">{String(department.name)}</p>
            {department.description ? <p className="mt-2 text-sm text-ink-muted">{String(department.description)}</p> : null}
            {department.is_independent_function ? (
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-brand-electric">Independent function</p>
            ) : null}
          </li>
        ))}
      </ul>
    ) : null;
  } else if (first && TOPIC_SECTIONS[first]) {
    const topics = await getPharmaTopics(TOPIC_SECTIONS[first]);
    const partners = first === "business-development" || first === "research-collaboration"
      ? await getPharmaPartnerships()
      : [];
    body = (
      <div className="space-y-8">
        <TopicGrid
          topics={topics}
          emptyTitle="Topics will be published when confirmed"
          emptyMessage="This section has no published topic labels yet."
        />
        {first === "business-development" || first === "research-collaboration" ? (
          <section className="space-y-3">
            <h2 className="text-2xl font-semibold text-ink">Published partners</h2>
            <EntityList
              items={partners.map((partner) => ({
                id: String(partner.id),
                href: `${BASE}/${first}`,
                title: String(partner.partner_name),
                meta: String(partner.partnership_type).replace(/_/g, " "),
              }))}
              emptyTitle="No partners are public yet"
              emptyMessage="Named partners appear only with written public consent."
            />
          </section>
        ) : null}
      </div>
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

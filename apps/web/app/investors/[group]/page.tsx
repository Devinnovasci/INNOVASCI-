import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DocumentList, InvestorContentList } from "@/components/investors";
import { getInvestorGroup, INVESTOR_GROUP_ROUTES, type InvestorGroupSlug } from "@/lib/investors";

export const revalidate = 300;

const TITLES: Record<InvestorGroupSlug, string> = {
  "investment-thesis": "Investment Thesis",
  "company-investment": "Company & Investment",
  governance: "Corporate Governance",
  "funding-capital": "Funding & Capital",
  "esg-impact": "ESG & Scientific Impact",
  resources: "Investor Resources",
  "market-research": "Market & Investor Research",
};

type Params = Promise<{ group: string }>;

export function generateStaticParams() {
  return Object.keys(INVESTOR_GROUP_ROUTES).map((group) => ({ group }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { group } = await params;
  if (!(group in INVESTOR_GROUP_ROUTES)) return { title: "Not found", robots: { index: false, follow: false } };
  const title = TITLES[group as InvestorGroupSlug];
  return { title: `${title} — Investor Relations`, description: `${title} for InnovaSci AI Labs investor relations.`, alternates: { canonical: `/investors/${group}` } };
}

export default async function InvestorGroupPage({ params }: { params: Params }) {
  const { group } = await params;
  if (!(group in INVESTOR_GROUP_ROUTES)) notFound();
  const data = await getInvestorGroup(group as InvestorGroupSlug);
  const title = TITLES[group as InvestorGroupSlug];
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Investor Relations", href: "/investors" }, { label: title }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">INVESTOR RELATIONS</p><h1 className="mt-3 text-4xl font-semibold text-ink">{title}</h1></div>
      <InvestorContentList items={data.content} />
      {data.documents.length > 0 ? <section><h2 className="text-2xl font-semibold text-ink">Corporate policies</h2><DocumentList documents={data.documents} showTabs /></section> : null}
    </div>
  );
}

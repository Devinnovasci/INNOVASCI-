import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { AlertSubscribeForm, AnnouncementCard, DocumentList, FlowGraphic, FundingRoundCard, InvestorContentList } from "@/components/investors";
import { getInvestorLanding, getInvestorPresentation, type InvestorSection } from "@/lib/investors";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Investor Relations",
  description: "InnovaSci AI Labs investor relations: investment thesis, governance, announcements, reports, funding and secure data room.",
  alternates: { canonical: "/investors" },
  openGraph: { title: "Investor Relations", description: "Building the infrastructure for AI-powered scientific discovery, technology development, and intelligent commercialization.", url: "/investors", type: "website" },
};

function section(sections: InvestorSection[], type: string) {
  return sections.find((item) => item.type === type);
}

function text(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function steps(data: Record<string, unknown>): string[] {
  return Array.isArray(data.steps) ? data.steps.filter((item): item is string => typeof item === "string") : [];
}

function group(content: Awaited<ReturnType<typeof getInvestorLanding>>["content"], key: string) {
  return content.filter((item) => item.groupKey === key).sort((a, b) => a.displayOrder - b.displayOrder);
}

export default async function InvestorsPage() {
  const [landing, presentation] = await Promise.all([getInvestorLanding(), getInvestorPresentation()]);
  const { sections, content, announcements, reports, corporateDocuments, funding } = landing;
  const hero = section(sections, "ir_hero");
  const heroData = hero?.data ?? {};
  const flow = section(sections, "ir_flow");
  const primaryHref = text(heroData, "primary_cta_href") || "/investors/investment-thesis";
  const secondaryHref = text(heroData, "secondary_cta_href") || "/investors/contact";

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "InnovaSci AI Labs",
        url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai",
        logo: `${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://innovasci.ai").replace(/\/$/, "")}/brand/innovasci-logo.svg`,
      }} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Investor Relations" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{text(heroData, "eyebrow") || "INVESTOR RELATIONS"}</p>
          <h1 className="mt-3 max-w-5xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{text(heroData, "heading") || "INVESTOR RELATIONS"}</h1>
          {text(heroData, "body") ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{text(heroData, "body")}</p> : null}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href={primaryHref}>{text(heroData, "primary_cta_label") || "Explore Investment Opportunity"} →</Link>
            {presentation ? <Link className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10" href={`/api/investors/documents/${presentation.id}`}>Download Investor Presentation</Link> : null}
            <Link className="rounded-md border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10" href={secondaryHref}>{text(heroData, "secondary_cta_label") || "Contact Investor Relations"} →</Link>
          </div>
          <FlowGraphic steps={steps(flow?.data ?? {})} />
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        <section data-investor-section="investment_thesis">
          <h2 className="text-2xl font-semibold text-ink">INVESTMENT THESIS</h2>
          <InvestorContentList items={group(content, "investment_thesis")} />
        </section>

        <section data-investor-section="company_investment">
          <h2 className="text-2xl font-semibold text-ink">COMPANY & INVESTMENT</h2>
          <InvestorContentList items={group(content, "company_investment")} />
        </section>

        <section data-investor-section="governance">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">CORPORATE GOVERNANCE</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/investors/governance">Governance details →</Link></div>
          <InvestorContentList items={group(content, "governance").slice(0, 4)} />
          {corporateDocuments.length > 0 ? <><h3 className="mt-6 text-lg font-semibold">Corporate policies</h3><DocumentList documents={corporateDocuments} /></> : null}
        </section>

        <section data-investor-section="announcements">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">INVESTOR ANNOUNCEMENTS</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/investors/announcements">All announcements →</Link></div>
          {announcements.length === 0 ? <div className="mt-5"><EmptyState title="No investor announcements yet" message="Published announcements appear here after approval." /></div> : <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{announcements.map((item) => <AnnouncementCard key={item.id} item={item} />)}</ul>}
        </section>

        <section data-investor-section="reports">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-semibold text-ink">REPORTS & PRESENTATIONS</h2><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/investors/reports-presentations">All reports and presentations →</Link></div>
          <DocumentList documents={reports} showTabs />
          <h3 className="mt-8 text-lg font-semibold">Corporate & Investment Documents</h3>
          <DocumentList documents={corporateDocuments} showTabs />
        </section>

        <section data-investor-section="funding_capital">
          <h2 className="text-2xl font-semibold text-ink">FUNDING & CAPITAL</h2>
          <InvestorContentList items={group(content, "funding_capital")} />
          <h3 className="mt-6 text-lg font-semibold">Funding history</h3>
          {funding.length === 0 ? <p className="mt-3 text-sm text-ink-muted">No funding information is currently published.</p> : <ul className="mt-4 grid gap-5 md:grid-cols-2">{funding.map((round) => <FundingRoundCard key={round.id} round={round} />)}</ul>}
        </section>

        <section data-investor-section="esg_impact">
          <h2 className="text-2xl font-semibold text-ink">ESG & SCIENTIFIC IMPACT</h2>
          <InvestorContentList items={group(content, "esg_impact")} />
        </section>

        <section data-investor-section="resources">
          <h2 className="text-2xl font-semibold text-ink">INVESTOR RESOURCES</h2>
          <InvestorContentList items={group(content, "resources")} />
        </section>

        <section data-investor-section="market_research">
          <h2 className="text-2xl font-semibold text-ink">MARKET & INVESTOR RESEARCH</h2>
          <InvestorContentList items={group(content, "market_research")} />
        </section>

        <section data-investor-section="investor_contact">
          <h2 className="text-2xl font-semibold text-ink">INVESTOR CONTACT</h2>
          <p className="mt-3 max-w-measure text-sm text-ink-muted">Investor inquiries are reviewed by the Investor Relations team. Email alerts require double opt-in.</p>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div><h3 className="font-semibold">Investor inquiry</h3><Link className="mt-2 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/investors/contact">Contact Investor Relations →</Link></div>
            <div><h3 className="font-semibold">Email alerts</h3><AlertSubscribeForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /></div>
          </div>
        </section>

        <section data-investor-section="data_room" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-10 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">SECURE INVESTOR DATA ROOM</h2>
          <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">Confidential financial, legal, cap-table, IP and technology materials are available only after authentication, approval, NDA confirmation where required, and a scoped, time-limited grant. Every access is logged.</p>
          <Link className="mt-5 inline-flex rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href="/investors/data-room">Request Access →</Link>
        </section>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonProse } from "@/components/collaborations";
import { JsonLd } from "@/components/json-ld";
import { getCaseStudy } from "@/lib/collaborations";
import { buildCaseStudyJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCaseStudy(slug);
  if (!result) return { title: "Case study not found", robots: { index: false, follow: false } };
  return {
    title: result.study.seoTitle || result.study.title,
    description: result.study.seoDescription || undefined,
    alternates: { canonical: `/collaborations/case-studies/${slug}` },
    openGraph: { title: result.study.title, description: result.study.seoDescription || undefined, url: `/collaborations/case-studies/${slug}`, type: "article" },
  };
}

const SECTIONS = [
  ["challenge", "Challenge"],
  ["collaboration", "Collaboration"],
  ["approach", "Approach"],
  ["technologyScience", "Technology & Science"],
  ["outcome", "Outcome"],
  ["impact", "Impact"],
] as const;

export default async function CaseStudyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await getCaseStudy(slug);
  if (!result) notFound();
  const { study, partner } = result;
  return (
    <>
      <JsonLd data={buildCaseStudyJsonLd(study, partner)} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Case Studies", href: "/collaborations/case-studies" }, { label: study.title }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{study.partnerName}</p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold sm:text-5xl">{study.title}</h1>
          {study.seoDescription ? <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">{study.seoDescription}</p> : null}
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {SECTIONS.map(([key, label]) => {
          const value = study[key];
          return value ? <section key={key}><h2 className="text-2xl font-semibold">{label}</h2><div className="mt-3"><JsonProse value={value} /></div></section> : null;
        })}
        <div className="rounded-lg border border-line bg-muted p-6">
          <p className="text-sm text-ink-muted">Partner: <Link className="font-semibold text-brand-deep hover:text-brand-electric" href={`/collaborations/partners/${study.partnerSlug}`}>{study.partnerName}</Link></p>
          {study.collaborationSlug ? <p className="mt-2 text-sm text-ink-muted">Related collaboration: {study.collaborationTitle}</p> : null}
          <Link className="mt-4 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/collaborations/case-studies">← All case studies</Link>
        </div>
      </div>
    </>
  );
}

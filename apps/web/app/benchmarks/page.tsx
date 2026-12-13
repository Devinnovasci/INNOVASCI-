import type { Metadata } from "next";
import Link from "next/link";
import { BenchmarkDomainCards, BenchmarkExplorer, LeaderboardView, ModelComparisonView } from "@/components/benchmark";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import {
  ctaLinks,
  getBenchmarkComparison,
  getBenchmarkLanding,
  sectionData,
  textField,
  type BenchmarkSection,
} from "@/lib/benchmarks";
import { buildBenchmarksCollectionJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { page, seo } = await getBenchmarkLanding();
  const title = seo?.title?.trim() || page?.title || "Benchmarks";
  const description = seo?.description?.trim() || "Scientific AI evaluation and benchmarking infrastructure.";
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || "/benchmarks" },
    openGraph: { title, description, url: "/benchmarks", type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

function sectionByType(sections: BenchmarkSection[], type: string) {
  return sections.find((section) => section.type === type);
}

function Heading({ section, fallback }: { section: BenchmarkSection | undefined; fallback: string }) {
  const data = sectionData(section);
  return <h2 className="text-2xl font-semibold text-ink">{textField(data, "heading") || fallback}</h2>;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function BenchmarksPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [{ page, sections, domains, benchmarks, featured, leaderboard, dimensions, methodology }, comparison] = await Promise.all([
    getBenchmarkLanding(),
    getBenchmarkComparison(),
  ]);
  const hero = sectionByType(sections, "hero");
  const heroData = sectionData(hero);
  const cta = sectionByType(sections, "cta");
  const ctaData = sectionData(cta);
  const ctaItems = ctaLinks(ctaData);
  const explorerOptions = {
    domains,
    categories: domains.flatMap((domain) => domain.categories.map((category) => ({ slug: category.slug, name: category.name }))),
    modalities: [...new Set(benchmarks.map((benchmark) => benchmark.modality).filter((value): value is string => Boolean(value)))],
    evaluations: [...new Set(benchmarks.map((benchmark) => benchmark.evaluationKind))],
  };
  const activeDimension = String(dimensions.find((dimension) => !dimension.is_overall)?.slug ?? dimensions[0]?.slug ?? "overall");
  const requestedModels = (Array.isArray(params.models) ? params.models : typeof params.models === "string" ? [params.models] : []).filter(Boolean);
  const selectedModels = requestedModels.length ? requestedModels : comparison.models.slice(0, 2).map((model) => model.submissionId);

  return (
    <>
      <JsonLd data={buildBenchmarksCollectionJsonLd(benchmarks)} />

      <section data-benchmark-section="hero" className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Benchmarks" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
            {textField(heroData, "eyebrow") || "BENCHMARKS"}
          </p>
          <h1 className="mt-3 max-w-5xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {textField(heroData, "heading") || page?.title || "BENCHMARKS"}
          </h1>
          {textField(heroData, "body") ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{textField(heroData, "body")}</p> : null}
          <div className="mt-7 flex flex-wrap gap-3">
            {ctaLinks(heroData).map((link) => (
              <Link key={link.href} href={link.href} className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">
                {link.label} →
              </Link>
            ))}
          </div>
          <p className="mt-5 text-sm text-white/75">
            <Link className="underline underline-offset-4 hover:text-white" href="/benchmarks/submit">Submit a Model →</Link>
            <span className="mx-3" aria-hidden="true">·</span>
            <Link className="underline underline-offset-4 hover:text-white" href="/benchmarks/methodology">Benchmark Methodology →</Link>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        <section data-benchmark-section="categories" aria-labelledby="benchmark-categories-heading">
          <Heading section={sectionByType(sections, "categories")} fallback="BENCHMARK CATEGORIES" />
          <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">Domains link to their platform and engine records. Benchmarks measure; engines perform the scientific work.</p>
          <div className="mt-6"><BenchmarkDomainCards domains={domains} /></div>
        </section>

        <section data-benchmark-section="featured" aria-labelledby="benchmark-featured-heading">
          <Heading section={sectionByType(sections, "featured")} fallback="FEATURED BENCHMARKS" />
          <div className="mt-6">
            {featured.length === 0 ? (
              <EmptyState title="No featured benchmarks published yet" message="Featured benchmarks appear only after approval and publication." />
            ) : (
              <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {featured.map((benchmark) => (
                  <li key={benchmark.id} className="rounded-lg border border-line bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{benchmark.domainName} · {benchmark.categoryName}</p>
                    <h3 className="mt-2 text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/benchmarks/${benchmark.domainSlug}/${benchmark.slug}`}>{benchmark.name}</Link></h3>
                    {benchmark.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{benchmark.description}</p> : null}
                    <p className="mt-3 text-xs text-ink-muted">{benchmark.metricName ?? "Metric not set"} · Dataset {benchmark.datasetName ?? "not set"} v{benchmark.datasetVersion ?? "—"} · v{benchmark.version}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section data-benchmark-section="explorer" aria-labelledby="benchmark-explorer-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><Heading section={sectionByType(sections, "explorer")} fallback="BENCHMARK EXPLORER" /><p className="mt-2 text-sm text-ink-muted">Search and filter the published benchmark registry.</p></div>
            <Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/benchmarks/explorer">Open full explorer →</Link>
          </div>
          <div className="mt-6"><BenchmarkExplorer benchmarks={benchmarks.slice(0, 12)} filters={{ q: "", domain: "", category: "", modality: "", evaluation: "" }} options={explorerOptions} /></div>
        </section>

        <section data-benchmark-section="leaderboard" aria-labelledby="benchmark-leaderboard-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><Heading section={sectionByType(sections, "leaderboard")} fallback="LEADERBOARD" /><p className="mt-2 text-sm text-ink-muted">Per-dimension results only. No overall-only view exists.</p></div>
            <Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/benchmarks/leaderboard">Open leaderboard →</Link>
          </div>
          <div className="mt-6"><LeaderboardView dimensions={dimensions} rows={leaderboard} activeDimension={activeDimension} /></div>
        </section>

        <section data-benchmark-section="comparison" aria-labelledby="benchmark-comparison-heading">
          <Heading section={sectionByType(sections, "comparison")} fallback="MODEL COMPARISON" />
          <div className="mt-6"><ModelComparisonView models={comparison.models} results={comparison.results} selected={selectedModels} /></div>
        </section>

        <section data-benchmark-section="methodology" aria-labelledby="benchmark-methodology-heading">
          <Heading section={sectionByType(sections, "methodology")} fallback="METHODOLOGY" />
          {methodology.length === 0 ? (
            <div className="mt-6"><EmptyState title="Methodology will be published once approved" message="Approved methodology sections appear here." /></div>
          ) : (
            <ul className="mt-6 grid gap-3 md:grid-cols-2">
              {methodology.slice(0, 6).map((item) => <li key={item.id} className="rounded-lg border border-line bg-white p-4 text-sm font-medium">{String(item.title)}</li>)}
            </ul>
          )}
          <Link className="mt-5 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/benchmarks/methodology">Read the benchmark methodology →</Link>
        </section>

        <section data-benchmark-section="submit" aria-labelledby="benchmark-submit-heading">
          <Heading section={sectionByType(sections, "submit")} fallback="SUBMIT A MODEL" />
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-line bg-white p-6">
            <p className="max-w-measure text-sm leading-relaxed text-ink-muted">Submit a model, agent or workflow for governed evaluation on ISCF. Artifacts are private and scanned before evaluation.</p>
            <Link className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" href="/benchmarks/submit">Submit / evaluate a model →</Link>
          </div>
        </section>

        <section data-benchmark-section="cta" className="rounded-lg bg-gradient-to-br from-brand-deep via-brand-electric to-brand-purple px-6 py-12 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">{textField(ctaData, "heading") || "EVALUATE WITH INNOVASCI"}</h2>
          {textField(ctaData, "body") ? <p className="mt-3 max-w-measure text-sm leading-relaxed text-white/85">{textField(ctaData, "body")}</p> : null}
          {ctaItems.length > 0 ? (
            <ul className="mt-6 flex flex-wrap gap-3">
              {ctaItems.map((link) => <li key={link.href}><Link className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan" href={link.href}>{link.label} →</Link></li>)}
            </ul>
          ) : null}
        </section>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BenchmarkResultsTable, LeaderboardView } from "@/components/benchmark";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { getBenchmarkDetail } from "@/lib/benchmarks";
import { buildBenchmarkJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = Promise<{ domain: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { domain, slug } = await params;
  const detail = await getBenchmarkDetail(domain, slug);
  if (!detail) return { title: "Benchmark not found", robots: { index: false, follow: false } };
  const benchmark = detail.benchmark;
  const title = benchmark.seoTitle || benchmark.name;
  const description = benchmark.seoDescription || benchmark.description || undefined;
  return {
    title,
    description,
    alternates: { canonical: benchmark.canonicalPath || `/benchmarks/${benchmark.domainSlug}/${benchmark.slug}` },
    openGraph: { title, description, url: `/benchmarks/${benchmark.domainSlug}/${benchmark.slug}`, type: "article" },
  };
}

export default async function BenchmarkDetailPage({ params }: { params: Params }) {
  const { domain, slug } = await params;
  const detail = await getBenchmarkDetail(domain, slug);
  if (!detail) notFound();
  const { benchmark, metrics, dimensions, baselines, versions, related, results, leaderboard } = detail;
  const activeDimension = String(dimensions.find((dimension) => !dimension.is_overall)?.slug ?? dimensions[0]?.slug ?? "overall");
  const protocolSteps = Array.isArray(benchmark.protocolSteps) ? benchmark.protocolSteps : [];

  return (
    <>
      <JsonLd data={buildBenchmarkJsonLd(benchmark)} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Benchmarks", href: "/benchmarks" }, { label: benchmark.domainName, href: `/benchmarks/explorer?domain=${encodeURIComponent(benchmark.domainSlug)}` }, { label: benchmark.name }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">{benchmark.domainName} · {benchmark.categoryName}</p>
          <h1 className="mt-3 text-balance text-4xl font-semibold sm:text-5xl">{benchmark.name}</h1>
          {benchmark.acronym ? <p className="mt-2 text-sm text-white/70">{benchmark.acronym}</p> : null}
          {benchmark.description ? <p className="mt-4 max-w-measure text-base leading-relaxed text-white/80">{benchmark.description}</p> : null}
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-white/60">Benchmark version</dt><dd className="font-semibold">{benchmark.version}</dd></div>
            <div><dt className="text-white/60">Evaluation kind</dt><dd className="font-semibold capitalize">{benchmark.evaluationKind.replaceAll("_", " ")}</dd></div>
            <div><dt className="text-white/60">Modality</dt><dd className="font-semibold capitalize">{benchmark.modality?.replaceAll("_", " ") ?? "Not specified"}</dd></div>
            <div><dt className="text-white/60">Primary metric</dt><dd className="font-semibold">{benchmark.metricName ? `${benchmark.metricName} v${benchmark.metricVersion}` : "Not set"}</dd></div>
          </dl>
          {benchmark.platformSlug || benchmark.enginePlatformSlug ? (
            <p className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-brand-cyan">
              {benchmark.platformSlug ? <Link className="hover:text-white" href={`/platforms/${benchmark.platformSlug}`}>{benchmark.platformName ?? "Platform"} →</Link> : null}
              {benchmark.enginePlatformSlug && benchmark.engineName ? <Link className="hover:text-white" href={`/platforms/${benchmark.enginePlatformSlug}`}>{benchmark.engineName} →</Link> : null}
            </p>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <section aria-labelledby="benchmark-specification">
          <h2 id="benchmark-specification" className="text-2xl font-semibold">Specification</h2>
          <dl className="mt-4 grid gap-5 rounded-lg border border-line bg-white p-6 md:grid-cols-2">
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Task</dt><dd className="mt-1 text-sm">{benchmark.task ?? "Not specified"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Dataset</dt><dd className="mt-1 text-sm">{benchmark.datasetName ?? "Not set"} {benchmark.datasetVersion ? `v${benchmark.datasetVersion}` : ""} {benchmark.datasetKind ? `(${benchmark.datasetKind})` : ""}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Dataset license</dt><dd className="mt-1 text-sm">{benchmark.datasetLicense ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Evaluation protocol</dt><dd className="mt-1 text-sm">{benchmark.protocolName ?? "Not set"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Scientific problem</dt><dd className="mt-1 text-sm">{benchmark.scientificProblem ?? "Not specified"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Task definition</dt><dd className="mt-1 text-sm">{benchmark.taskDefinition ?? "Not specified"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Methodology</dt><dd className="mt-1 text-sm">{benchmark.methodology ?? "See the methodology page."}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Limitations</dt><dd className="mt-1 text-sm">{benchmark.limitations ?? "Not specified"}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Citation</dt><dd className="mt-1 text-sm">{benchmark.citation ?? "No citation recorded."}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="benchmark-dataset">
          <h2 id="benchmark-dataset" className="text-2xl font-semibold">Dataset and governance</h2>
          <dl className="mt-4 grid gap-5 rounded-lg border border-line bg-white p-6 md:grid-cols-2">
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Dataset</dt><dd className="mt-1 text-sm">{benchmark.datasetName ?? "Not set"} {benchmark.datasetVersion ? `v${benchmark.datasetVersion}` : ""}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Access level</dt><dd className="mt-1 text-sm">{benchmark.datasetAccessLevel ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Provenance</dt><dd className="mt-1 text-sm">{benchmark.datasetProvenance ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">License</dt><dd className="mt-1 text-sm">{benchmark.datasetLicense ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Leakage check</dt><dd className="mt-1 text-sm capitalize">{benchmark.datasetLeakageCheckStatus?.replaceAll("_", " ") ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Decontamination</dt><dd className="mt-1 text-sm capitalize">{benchmark.datasetDecontaminationStatus?.replaceAll("_", " ") ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Quality notes</dt><dd className="mt-1 text-sm">{benchmark.datasetQualityNotes ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Usage restrictions</dt><dd className="mt-1 text-sm">{benchmark.datasetUsageRestrictions ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Privacy</dt><dd className="mt-1 text-sm">{benchmark.datasetPrivacyNotes ?? "Not recorded"}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Security</dt><dd className="mt-1 text-sm">{benchmark.datasetSecurityNotes ?? "Not recorded"}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="benchmark-protocol">
          <h2 id="benchmark-protocol" className="text-2xl font-semibold">Evaluation protocol</h2>
          <div className="mt-4 rounded-lg border border-line bg-white p-6">
            <p className="font-semibold">{benchmark.protocolName ?? "Not set"}</p>
            {benchmark.protocolDescription ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{benchmark.protocolDescription}</p> : null}
            {benchmark.protocolStatisticalTesting ? <p className="mt-2 text-sm text-ink-muted">Statistical testing: {benchmark.protocolStatisticalTesting}</p> : null}
            <p className="mt-2 text-sm text-ink-muted">Data splits are defined by the evaluation protocol and the dataset version. A published benchmark requires passed leakage and decontamination checks.</p>
            {protocolSteps.length > 0 ? (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
                {protocolSteps.map((step, index) => <li key={index}>{typeof step === "string" ? step : JSON.stringify(step)}</li>)}
              </ol>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="benchmark-results">
          <h2 id="benchmark-results" className="text-2xl font-semibold">Published results</h2>
          <div className="mt-4"><BenchmarkResultsTable results={results} /></div>
        </section>

        <section aria-labelledby="benchmark-leaderboard">
          <h2 id="benchmark-leaderboard" className="text-2xl font-semibold">Leaderboard by dimension</h2>
          <p className="mt-2 text-sm text-ink-muted">No overall-only ranking is shown. Every score carries its metric, benchmark version, dataset version, environment and date.</p>
          <div className="mt-4"><LeaderboardView dimensions={dimensions} rows={leaderboard} activeDimension={activeDimension} /></div>
        </section>

        <section aria-labelledby="benchmark-reproducibility">
          <h2 id="benchmark-reproducibility" className="text-2xl font-semibold">Reproducibility</h2>
          <dl className="mt-4 grid gap-4 rounded-lg border border-line bg-white p-6 text-sm md:grid-cols-3">
            <div><dt className="font-semibold text-ink-muted">Benchmark version</dt><dd>{benchmark.version}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Dataset version</dt><dd>{benchmark.datasetVersion ?? "Not set"}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Metric version</dt><dd>{benchmark.metricVersion ?? "Not set"}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Evaluation protocol</dt><dd>{benchmark.protocolName ?? "Not set"}</dd></div>
            <div><dt className="font-semibold text-ink-muted">Evaluation environment</dt><dd>ISCF; environment is recorded per result</dd></div>
            <div><dt className="font-semibold text-ink-muted">Citation</dt><dd>{benchmark.citation ?? "Not recorded"}</dd></div>
          </dl>
        </section>

        <section aria-labelledby="benchmark-metrics">
          <h2 id="benchmark-metrics" className="text-2xl font-semibold">Metrics</h2>
          {metrics.length === 0 ? <div className="mt-4"><EmptyState title="No metrics configured" message="A published benchmark always has a primary metric." /></div> : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {metrics.map((row) => (
                <li key={`${row.metric_id}`} className="rounded-lg border border-line bg-white p-4">
                  <p className="font-semibold">{String(row.metric?.name ?? "Metric")} {row.metric?.version ? `v${row.metric.version}` : ""} {row.is_primary ? <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">Primary</span> : null}</p>
                  {row.metric?.description ? <p className="mt-1 text-sm text-ink-muted">{String(row.metric.description)}</p> : null}
                  <p className="mt-1 text-xs text-ink-muted">Higher is better: {row.metric?.higher_is_better ? "Yes" : "No"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {baselines.length > 0 ? (
          <section aria-labelledby="benchmark-baselines">
            <h2 id="benchmark-baselines" className="text-2xl font-semibold">Baselines</h2>
            <ul className="mt-4 space-y-2">
              {baselines.map((baseline) => <li key={String(baseline.id)} className="rounded-lg border border-line bg-white p-4 text-sm"><strong>{String(baseline.label)}</strong>{baseline.description ? ` — ${String(baseline.description)}` : ""}{baseline.score !== null && baseline.score !== undefined ? ` · ${String(baseline.score)}` : ""}</li>)}
            </ul>
          </section>
        ) : null}

        {versions.length > 0 ? (
          <section aria-labelledby="benchmark-versions">
            <h2 id="benchmark-versions" className="text-2xl font-semibold">Versions</h2>
            <ul className="mt-4 space-y-2">
              {versions.map((version) => <li key={String(version.id)} className="rounded-lg border border-line bg-white p-4 text-sm"><strong>v{String(version.version)}</strong>{version.released_at ? ` · ${String(version.released_at).slice(0, 10)}` : ""}{version.changelog ? ` — ${String(version.changelog)}` : ""}</li>)}
            </ul>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section aria-labelledby="benchmark-related">
            <h2 id="benchmark-related" className="text-2xl font-semibold">Related benchmarks</h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {related.map((item) => <li key={item.id}><Link className="text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/benchmarks/${item.domainSlug}/${item.slug}`}>{item.name} →</Link></li>)}
            </ul>
          </section>
        ) : null}

        <section className="rounded-lg border border-line bg-muted p-6">
          <h2 className="text-xl font-semibold">Evaluate against this benchmark</h2>
          <p className="mt-2 text-sm text-ink-muted">Submit a model, agent or workflow for governed evaluation. Results are published only after the full approval chain.</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-brand-deep">
            <Link className="hover:text-brand-electric" href="/benchmarks/submit">Submit a model →</Link>
            <Link className="hover:text-brand-electric" href="/benchmarks/methodology">Methodology →</Link>
            <Link className="hover:text-brand-electric" href="/benchmarks/leaderboard">Leaderboard →</Link>
          </div>
        </section>
      </div>
    </>
  );
}

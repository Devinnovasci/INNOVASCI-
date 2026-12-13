import Link from "next/link";
import { EmptyState } from "./empty-state";
import type {
  BenchmarkDomain,
  BenchmarkResultRow,
  BenchmarkSummary,
  LeaderboardRow,
} from "@/lib/benchmarks";

function scoreText(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

export function ScoreCell({ result }: { result: BenchmarkResultRow }) {
  return (
    <details className="group inline-block">
      <summary className="cursor-pointer list-none rounded-sm font-semibold text-ink underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
        {scoreText(result.score)}
        <span className="sr-only">. Show metric, versions and evaluation details</span>
      </summary>
      <dl className="mt-2 grid min-w-64 grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md border border-line bg-white p-3 text-xs">
        <dt className="font-semibold text-ink-muted">Metric</dt>
        <dd>{result.metricName} v{result.metricVersion}</dd>
        <dt className="font-semibold text-ink-muted">Benchmark</dt>
        <dd>{result.benchmarkName} v{result.benchmarkVersion}</dd>
        <dt className="font-semibold text-ink-muted">Dataset</dt>
        <dd>{result.datasetName} v{result.datasetVersion}</dd>
        <dt className="font-semibold text-ink-muted">Environment</dt>
        <dd>{result.evaluationEnvironment}</dd>
        <dt className="font-semibold text-ink-muted">Evaluated</dt>
        <dd>{result.evaluatedOn}</dd>
      </dl>
    </details>
  );
}

export function BenchmarkDomainCards({ domains }: { domains: BenchmarkDomain[] }) {
  if (domains.length === 0) {
    return <EmptyState title="No benchmark domains published yet" message="Domains appear after BMS taxonomy is approved and published." />;
  }
  return (
    <ul className="grid gap-5 lg:grid-cols-3">
      {domains.map((domain) => (
        <li key={domain.id} className="rounded-lg border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-deep">{domain.name}</p>
          {domain.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{domain.description}</p> : null}
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${domain.name} categories`}>
            {domain.categories.slice(0, 6).map((category) => (
              <li key={category.id} className="rounded-full bg-muted px-2.5 py-1 text-xs text-ink-muted">
                {category.name}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link className="text-brand-deep hover:text-brand-electric" href={`/benchmarks/explorer?domain=${encodeURIComponent(domain.slug)}`}>
              Explore {domain.name} →
            </Link>
            {domain.platformSlug ? (
              <Link className="text-brand-deep hover:text-brand-electric" href={`/platforms/${domain.platformSlug}`}>
                {domain.platformName ?? "Platform"} →
              </Link>
            ) : null}
          </div>
          {domain.categories.some((category) => category.engineName && category.enginePlatformSlug) ? (
            <p className="mt-3 text-xs text-ink-muted">
              Engine links:{" "}
              {domain.categories
                .filter((category) => category.engineName && category.enginePlatformSlug)
                .slice(0, 3)
                .map((category, index) => (
                  <span key={category.id}>
                    {index > 0 ? ", " : ""}
                    <Link className="underline underline-offset-2 hover:text-brand-deep" href={`/platforms/${category.enginePlatformSlug}`}>
                      {category.engineName}
                    </Link>
                  </span>
                ))}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function BenchmarkTable({ benchmarks }: { benchmarks: BenchmarkSummary[] }) {
  if (benchmarks.length === 0) {
    return <EmptyState title="No benchmarks published yet" message="Benchmarks appear after scientific, technical and Super Admin approval." />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">Published benchmarks</caption>
        <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th scope="col" className="px-4 py-3">Name</th>
            <th scope="col" className="px-4 py-3">Domain</th>
            <th scope="col" className="px-4 py-3">Task</th>
            <th scope="col" className="px-4 py-3">Modality</th>
            <th scope="col" className="px-4 py-3">Metric</th>
            <th scope="col" className="px-4 py-3">Dataset</th>
            <th scope="col" className="px-4 py-3">Version</th>
            <th scope="col" className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {benchmarks.map((benchmark) => (
            <tr key={benchmark.id}>
              <th scope="row" className="px-4 py-3 font-semibold">
                <Link className="text-brand-deep hover:text-brand-electric" href={`/benchmarks/${benchmark.domainSlug}/${benchmark.slug}`}>
                  {benchmark.name}
                  {benchmark.acronym ? <span className="block text-xs font-normal text-ink-muted">{benchmark.acronym}</span> : null}
                </Link>
              </th>
              <td className="px-4 py-3">{benchmark.domainName}</td>
              <td className="px-4 py-3">{benchmark.task ?? "—"}</td>
              <td className="px-4 py-3 capitalize">{benchmark.modality?.replaceAll("_", " ") ?? "—"}</td>
              <td className="px-4 py-3">{benchmark.metricName ?? "—"}</td>
              <td className="px-4 py-3">{benchmark.datasetName ?? "—"}</td>
              <td className="px-4 py-3">{benchmark.version}</td>
              <td className="px-4 py-3">Published</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BenchmarkExplorer({
  benchmarks,
  filters,
  options,
}: {
  benchmarks: BenchmarkSummary[];
  filters: { q: string; domain: string; category: string; modality: string; evaluation: string };
  options: { domains: BenchmarkDomain[]; categories: Array<{ slug: string; name: string }>; modalities: string[]; evaluations: string[] };
}) {
  return (
    <div className="space-y-6">
      <form method="get" className="grid gap-3 rounded-lg border border-line bg-white p-5 md:grid-cols-2 xl:grid-cols-6" aria-label="Filter benchmarks">
        <label className="text-sm font-medium xl:col-span-2">
          Search
          <input name="q" defaultValue={filters.q} className="mt-1 w-full rounded-md border border-line px-3 py-2" placeholder="Name, acronym or task" />
        </label>
        <label className="text-sm font-medium">
          Domain
          <select name="domain" defaultValue={filters.domain} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2">
            <option value="">All domains</option>
            {options.domains.map((domain) => <option key={domain.id} value={domain.slug}>{domain.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Category
          <select name="category" defaultValue={filters.category} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2">
            <option value="">All categories</option>
            {options.categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Modality
          <select name="modality" defaultValue={filters.modality} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2">
            <option value="">All modalities</option>
            {options.modalities.map((modality) => <option key={modality} value={modality}>{modality.replaceAll("_", " ")}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Evaluation
          <select name="evaluation" defaultValue={filters.evaluation} className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2">
            <option value="">All types</option>
            {options.evaluations.map((kind) => <option key={kind} value={kind}>{kind.replaceAll("_", " ")}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2 xl:col-span-6">
          <button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Apply filters</button>
          <Link className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-muted" href="/benchmarks/explorer">Reset</Link>
          <p className="ml-auto text-sm text-ink-muted" role="status">{benchmarks.length} result{benchmarks.length === 1 ? "" : "s"}</p>
        </div>
      </form>
      <BenchmarkTable benchmarks={benchmarks} />
    </div>
  );
}

export function LeaderboardView({
  dimensions,
  rows,
  activeDimension,
}: {
  dimensions: Array<Record<string, unknown>>;
  rows: LeaderboardRow[];
  activeDimension: string;
}) {
  const active = dimensions.find((dimension) => dimension.slug === activeDimension) ?? dimensions.find((dimension) => !dimension.is_overall) ?? dimensions[0];
  const visible = rows.filter((row) => row.dimensionSlug === active?.slug);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Leaderboard dimensions">
        {dimensions.map((dimension) => {
          const slug = String(dimension.slug);
          const selected = slug === active?.slug;
          return (
            <Link
              key={slug}
              href={`/benchmarks/leaderboard?dimension=${encodeURIComponent(slug)}`}
              role="tab"
              aria-selected={selected}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${selected ? "border-brand-deep bg-brand-deep text-white" : "border-line bg-white text-ink hover:bg-muted"}`}
            >
              {String(dimension.name)}
            </Link>
          );
        })}
      </div>
      {!active ? (
        <EmptyState title="Leaderboard dimensions are not published yet" message="The leaderboard never shows an overall-only view." />
      ) : visible.length === 0 ? (
        <EmptyState title="No evaluated models yet" message={`No published ${String(active.name)} results are available.`} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">{String(active.name)} leaderboard, with metric and version details for every score</caption>
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Rank</th>
                <th scope="col" className="px-4 py-3">Model</th>
                <th scope="col" className="px-4 py-3">Benchmark</th>
                <th scope="col" className="px-4 py-3">Metric</th>
                <th scope="col" className="px-4 py-3">Score</th>
                <th scope="col" className="px-4 py-3">Developer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-semibold">{row.rank}</td>
                  <td className="px-4 py-3">{row.modelName} <span className="text-ink-muted">{row.modelVersion}</span></td>
                  <td className="px-4 py-3">{row.benchmarkName}</td>
                  <td className="px-4 py-3">{row.metricName}</td>
                  <td className="px-4 py-3"><ScoreCell result={row} /></td>
                  <td className="px-4 py-3">{row.developer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ModelComparisonView({
  models,
  results,
  selected,
}: {
  models: Array<{ submissionId: string; label: string; developer: string; modelType: string }>;
  results: BenchmarkResultRow[];
  selected: string[];
}) {
  const chosen = selected.filter((id) => models.some((model) => model.submissionId === id));
  const visible = results.filter((result) => chosen.includes(result.submissionId));
  return (
    <div className="space-y-5">
      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-5">
        {[0, 1].map((index) => (
          <label key={index} className="text-sm font-medium">
            Model {index + 1}
            <select name="models" defaultValue={selected[index] ?? ""} className="mt-1 block min-w-56 rounded-md border border-line bg-white px-3 py-2">
              <option value="">Select a model</option>
              {models.map((model) => <option key={model.submissionId} value={model.submissionId}>{model.label}</option>)}
            </select>
          </label>
        ))}
        <button className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric" type="submit">Compare</button>
      </form>
      {models.length < 2 ? (
        <EmptyState title="Comparison needs at least two evaluated models" message="The comparison uses only published results; no placeholder model is shown." />
      ) : chosen.length < 2 ? (
        <EmptyState title="Select two evaluated models" message="Choose two models above to compare their published results." />
      ) : visible.length === 0 ? (
        <EmptyState title="No comparable published results" message="The selected models do not share a published benchmark result." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Model comparison using published benchmark results</caption>
              <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Model</th>
                  <th scope="col" className="px-4 py-3">Benchmark</th>
                  <th scope="col" className="px-4 py-3">Metric</th>
                  <th scope="col" className="px-4 py-3">Score</th>
                  <th scope="col" className="px-4 py-3">Developer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((result) => (
                  <tr key={result.id}>
                    <td className="px-4 py-3">{result.modelName} {result.modelVersion}</td>
                    <td className="px-4 py-3">{result.benchmarkName}</td>
                    <td className="px-4 py-3">{result.metricName}</td>
                    <td className="px-4 py-3"><ScoreCell result={result} /></td>
                    <td className="px-4 py-3">{result.developer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <figure className="rounded-lg border border-line bg-white p-5" aria-label="Model comparison chart">
            <figcaption className="text-sm font-semibold">Published score comparison</figcaption>
            <div className="mt-4 space-y-3">
              {visible.map((result) => {
                const width = Math.max(0, Math.min(100, Math.abs(result.score) <= 1 ? result.score * 100 : result.score));
                return (
                  <div key={`bar-${result.id}`} className="grid grid-cols-[12rem_1fr_5rem] items-center gap-3 text-sm">
                    <span className="truncate">{result.modelName} · {result.metricName}</span>
                    <span className="h-3 rounded-full bg-muted" aria-hidden="true">
                      <span className="block h-3 rounded-full bg-brand-electric" style={{ width: `${width}%` }} />
                    </span>
                    <span className="text-right font-semibold">{scoreText(result.score)}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-ink-muted">The table above is the accessible data alternative for this chart. Every score links to its metric and version details.</p>
          </figure>
        </>
      )}
    </div>
  );
}

export function BenchmarkResultsTable({ results }: { results: BenchmarkResultRow[] }) {
  if (results.length === 0) {
    return <EmptyState title="No evaluated models yet" message="Results appear only after leakage checks and the full approval chain." />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">Published results for this benchmark</caption>
        <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            <th scope="col" className="px-4 py-3">Model</th>
            <th scope="col" className="px-4 py-3">Metric</th>
            <th scope="col" className="px-4 py-3">Score</th>
            <th scope="col" className="px-4 py-3">Developer</th>
            <th scope="col" className="px-4 py-3">Evaluated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {results.map((result) => (
            <tr key={result.id}>
              <td className="px-4 py-3">{result.modelName} <span className="text-ink-muted">{result.modelVersion}</span>{result.correctionNote ? <span className="mt-1 block text-xs text-ink-muted">Correction: {result.correctionNote}</span> : null}</td>
              <td className="px-4 py-3">{result.metricName}</td>
              <td className="px-4 py-3"><ScoreCell result={result} /></td>
              <td className="px-4 py-3">{result.developer}</td>
              <td className="px-4 py-3">{result.evaluatedOn}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

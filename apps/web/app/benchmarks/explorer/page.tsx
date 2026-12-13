import type { Metadata } from "next";
import { BenchmarkExplorer } from "@/components/benchmark";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getBenchmarkLanding, searchBenchmarks } from "@/lib/benchmarks";

export const revalidate = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function value(params: Record<string, string | string[] | undefined>, key: string): string {
  const raw = params[key];
  return typeof raw === "string" ? raw : "";
}

export async function generateMetadata(): Promise<Metadata> {
  const { benchmarks } = await getBenchmarkLanding();
  return {
    title: "Benchmark Explorer",
    description: "Search and filter published scientific AI benchmarks.",
    alternates: { canonical: "/benchmarks/explorer" },
    robots: benchmarks.length === 0 ? { index: false, follow: false } : undefined,
  };
}

export default async function BenchmarkExplorerPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = {
    q: value(params, "q"),
    domain: value(params, "domain"),
    category: value(params, "category"),
    modality: value(params, "modality"),
    evaluation: value(params, "evaluation"),
  };
  const [{ domains, benchmarks: all }, benchmarks] = await Promise.all([
    getBenchmarkLanding(),
    searchBenchmarks(filters),
  ]);
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Benchmarks", href: "/benchmarks" }, { label: "Explorer" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">BENCHMARKS</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Benchmark Explorer</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Search by name, domain, category, modality and evaluation type. Only published public benchmarks appear.</p>
      </div>
      <BenchmarkExplorer
        benchmarks={benchmarks}
        filters={filters}
        options={{
          domains,
          categories: domains.flatMap((domain) => domain.categories.map((category) => ({ slug: category.slug, name: category.name }))),
          modalities: [...new Set(all.map((benchmark) => benchmark.modality).filter((item): item is string => Boolean(item)))],
          evaluations: [...new Set(all.map((benchmark) => benchmark.evaluationKind))],
        }}
      />
    </div>
  );
}

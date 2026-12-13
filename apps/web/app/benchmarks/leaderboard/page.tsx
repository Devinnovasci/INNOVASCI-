import type { Metadata } from "next";
import Link from "next/link";
import { LeaderboardView } from "@/components/benchmark";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getBenchmarkLeaderboard } from "@/lib/benchmarks";

export const revalidate = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  const { rows } = await getBenchmarkLeaderboard();
  return {
    title: "Benchmark Leaderboard",
    description: "Per-dimension leaderboards built only from published, leakage-checked benchmark results.",
    alternates: { canonical: "/benchmarks/leaderboard" },
    robots: rows.length === 0 ? { index: false, follow: false } : undefined,
  };
}

export default async function BenchmarkLeaderboardPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const requested = typeof params.dimension === "string" ? params.dimension : "";
  const { dimensions, rows } = await getBenchmarkLeaderboard();
  const active = dimensions.find((dimension) => dimension.slug === requested) ?? dimensions.find((dimension) => !dimension.is_overall) ?? dimensions[0];
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Benchmarks", href: "/benchmarks" }, { label: "Leaderboard" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">BENCHMARKS</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Leaderboard</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">
          Each dimension ranks only comparable published results. Every score shows its metric, benchmark version, dataset version and evaluation environment.
        </p>
      </div>
      <LeaderboardView dimensions={dimensions} rows={rows} activeDimension={String(active?.slug ?? "overall")} />
      <div className="flex flex-wrap gap-4 text-sm font-semibold text-brand-deep">
        <Link className="hover:text-brand-electric" href="/benchmarks/explorer">Explore benchmarks →</Link>
        <Link className="hover:text-brand-electric" href="/benchmarks/methodology">Read methodology →</Link>
      </div>
    </div>
  );
}

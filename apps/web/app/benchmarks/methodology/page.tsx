import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { getBenchmarkMethodology } from "@/lib/benchmarks";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Benchmark Methodology",
  description: "How InnovaSci designs benchmarks, prevents leakage, selects baselines and validates results.",
  alternates: { canonical: "/benchmarks/methodology" },
};

const RESPONSIBILITIES = [
  ["ModelForge", "Builds, trains, fine-tunes and adapts models. It never evaluates or scores them."],
  ["Benchmarks", "Evaluates, validates and compares scientific AI systems. It never trains or fine-tunes models."],
  ["Model Registry", "Versions and controls approved models."],
  ["ModelGateway", "Serves and integrates approved models for downstream platforms."],
  ["ISCF", "Executes evaluation jobs on CPU, GPU, HPC or containers. Evaluation never runs on Vercel or Supabase compute."],
  ["LifeDataMesh", "Provides governed life-science benchmark datasets."],
  ["AgriDataFabric", "Provides governed agriculture and food-system benchmark datasets."],
  ["LabSynape", "Runs optional physical or autonomous experimental validation."],
  ["LifeSynthara", "Uses evaluated models in life-science discovery workflows."],
  ["AgriIntelliX", "Uses evaluated models in agriculture and food-system workflows."],
] as const;

function bodyText(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(bodyText);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.entries(record).flatMap(([key, item]) => {
      const text = bodyText(item);
      return text.length ? [`${key.replaceAll("_", " ")}: ${text.join(" ")}`] : [];
    });
  }
  return [];
}

export default async function BenchmarkMethodologyPage() {
  const sections = await getBenchmarkMethodology();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Benchmarks", href: "/benchmarks" }, { label: "Methodology" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">BENCHMARKS</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Benchmark Methodology</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Scientific rigor, leakage prevention, reproducibility and honest limitations are part of every published benchmark.</p>
      </div>
      {sections.length === 0 ? (
        <EmptyState title="Methodology will be published once approved" message="Approved methodology sections appear here." />
      ) : (
        <ol className="space-y-4">
          {sections.map((section, index) => {
            const paragraphs = bodyText(section.body);
            return (
              <li key={section.id} className="rounded-lg border border-line bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Section {index + 1}</p>
                <h2 className="mt-1 text-xl font-semibold">{String(section.title)}</h2>
                {paragraphs.length > 0 ? paragraphs.map((paragraph) => <p key={paragraph} className="mt-3 text-sm leading-relaxed text-ink-muted">{paragraph}</p>) : <p className="mt-3 text-sm text-ink-muted">This section will be completed before publication.</p>}
              </li>
            );
          })}
        </ol>
      )}
      <section aria-labelledby="benchmark-responsibilities" className="rounded-lg border border-line bg-white p-5">
        <h2 id="benchmark-responsibilities" className="text-xl font-semibold">Ecosystem responsibilities</h2>
        <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">Evaluation is separate from model development, model control and model serving. Benchmarks measure scientific performance; they do not train models.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-muted">
              <tr><th scope="col" className="px-3 py-2">System</th><th scope="col" className="px-3 py-2">Responsibility</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {RESPONSIBILITIES.map(([system, responsibility]) => (
                <tr key={system}><th scope="row" className="px-3 py-2 font-semibold">{system}</th><td className="px-3 py-2 text-ink-muted">{responsibility}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Link className="inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href="/benchmarks">← Back to Benchmarks</Link>
    </div>
  );
}

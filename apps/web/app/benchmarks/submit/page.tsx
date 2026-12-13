import type { Metadata } from "next";
import { BenchmarkSubmitForm } from "@/components/benchmark-submit-form";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getBenchmarkLanding } from "@/lib/benchmarks";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Submit a Model",
  description: "Submit a scientific AI model, agent or workflow for governed evaluation on ISCF.",
  alternates: { canonical: "/benchmarks/submit" },
};

export default async function BenchmarkSubmitPage() {
  const { domains, benchmarks } = await getBenchmarkLanding();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Benchmarks", href: "/benchmarks" }, { label: "Submit a Model" }]} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">BENCHMARKS</p>
        <h1 className="mt-3 text-4xl font-semibold text-ink">Submit a Model for Evaluation</h1>
        <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">
          Submissions are private. InnovaSci validates the model interface, runs security checks, dispatches evaluation on ISCF and publishes only approved results.
        </p>
      </div>
      <BenchmarkSubmitForm domains={domains} benchmarks={benchmarks} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
    </div>
  );
}

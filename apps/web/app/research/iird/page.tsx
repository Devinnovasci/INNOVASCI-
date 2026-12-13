import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { BranchNav } from "@/components/branch-site";
import { EmptyState } from "@/components/empty-state";
import { JsonLd } from "@/components/json-ld";
import { buildBranchPageJsonLd } from "@/lib/seo";
import { getBranchPageData } from "@/lib/branch-sites";
import { getResearchLanding } from "@/lib/research";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const landing = await getResearchLanding();
  const content = landing.sections.institute?.content;
  const name =
    content && typeof content === "object" && !Array.isArray(content) && typeof content.institute_name === "string"
      ? content.institute_name
      : "InnovaSci Institute of Research & Development";
  return {
    title: `${name} | Research`,
    description: "The InnovaSci Institute of Research & Development: mission, vision, research strategy and infrastructure.",
    alternates: { canonical: "/research/iird" },
  };
}

export default async function IirdPage() {
  const [landing, branchData] = await Promise.all([
    getResearchLanding(),
    getBranchPageData("innova-sci-institute-of-research-development", "/research/iird"),
  ]);
  const content = landing.sections.institute?.content;
  const data = content && typeof content === "object" && !Array.isArray(content) ? (content as Record<string, unknown>) : {};
  const text = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : "");
  const domains = Array.isArray(data.domains) ? data.domains.filter((domain): domain is string => typeof domain === "string") : [];

  const instituteName = text("institute_name") || "InnovaSci Institute of Research & Development (IIR&D)";
  return (
    <>
      <JsonLd
        data={buildBranchPageJsonLd({
          name: instituteName,
          description: text("mission"),
          route: "/research/iird",
          parentName: "IIR&D",
          parentRoute: "/research/iird",
        })}
      />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Research", href: "/research" }, { label: "IIR&D" }]} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">INSTITUTE</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold leading-tight">{instituteName}</h1>
          <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{text("mission")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/research/iird/about" className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-cyan">About IIR&amp;D</Link>
            <Link href="/research" className="rounded-md border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Research hub</Link>
          </div>
        </div>
      </section>
      {branchData.site ? (
        <BranchNav site={branchData.site} nav={branchData.nav} currentRoute="/research/iird" />
      ) : null}
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        {!text("institute_name") ? (
          <EmptyState title="Institute profile not published" message="The IIR&D profile appears once its research hub content is published." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {text("vision") ? <section className="rounded-lg border border-line bg-white p-5"><h2 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Vision</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("vision")}</p></section> : null}
            {text("strategy") ? <section className="rounded-lg border border-line bg-white p-5"><h2 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Strategy</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("strategy")}</p></section> : null}
            {text("infrastructure") ? <section className="rounded-lg border border-line bg-white p-5 md:col-span-2"><h2 className="text-sm font-semibold uppercase tracking-wide text-brand-deep">Infrastructure</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("infrastructure")}</p></section> : null}
          </div>
        )}
        {domains.length > 0 ? (
          <section>
            <h2 className="text-xl font-semibold text-ink">Research domains</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{domains.map((domain) => <li key={domain} className="rounded-full bg-white px-3 py-1 text-sm text-ink-muted">{domain}</li>)}</ul>
          </section>
        ) : null}
      </div>
    </>
  );
}

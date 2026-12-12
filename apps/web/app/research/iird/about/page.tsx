import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getResearchLanding } from "@/lib/research";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About IIR&D | Research",
  description: "About the InnovaSci Institute of Research & Development.",
  alternates: { canonical: "/research/iird/about" },
};

export default async function IirdAboutPage() {
  const landing = await getResearchLanding();
  const content = landing.sections.institute?.content;
  const data = content && typeof content === "object" && !Array.isArray(content) ? (content as Record<string, unknown>) : {};
  const text = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : "");
  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Breadcrumbs tone="dark" items={[{ label: "Home", href: "/" }, { label: "Research", href: "/research" }, { label: "IIR&D", href: "/research/iird" }, { label: "About" }]} />
          <h1 className="mt-6 text-3xl font-semibold sm:text-4xl">About {text("institute_name") || "IIR&D"}</h1>
        </div>
      </section>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        {text("mission") ? <section><h2 className="text-xl font-semibold text-ink">Mission</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("mission")}</p></section> : null}
        {text("vision") ? <section><h2 className="text-xl font-semibold text-ink">Vision</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("vision")}</p></section> : null}
        {text("strategy") ? <section><h2 className="text-xl font-semibold text-ink">Strategy</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("strategy")}</p></section> : null}
        {text("infrastructure") ? <section><h2 className="text-xl font-semibold text-ink">Infrastructure</h2><p className="mt-2 text-sm leading-relaxed text-ink-muted">{text("infrastructure")}</p></section> : null}
        <Link href="/research" className="inline-block text-sm font-semibold text-brand-deep hover:underline">Back to the research hub</Link>
      </div>
    </>
  );
}

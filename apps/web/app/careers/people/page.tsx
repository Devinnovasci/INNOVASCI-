import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PeopleGrid } from "@/components/careers";
import { getPeople } from "@/lib/careers";

export const revalidate = 300;
export const metadata: Metadata = { title: "Our People", description: "Meet the scientists, engineers, researchers, technologists, product and commercial team at InnovaSci.", alternates: { canonical: "/careers/people" } };

export default async function PeoplePage() {
  const people = await getPeople();
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }, { label: "Our People" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">CAREERS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Our People</h1><p className="mt-3 max-w-measure text-sm text-ink-muted">Only profiles with recorded consent appear. Researcher records link to the research hub.</p></div>
      <PeopleGrid people={people} />
    </div>
  );
}

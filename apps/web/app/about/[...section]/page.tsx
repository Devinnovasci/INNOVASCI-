import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutSections } from "@/components/about";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import {
  ABOUT_SUBPAGES,
  getAboutData,
  isAboutSubpage,
  type AboutSectionType,
} from "@/lib/about";
import { buildAboutJsonLd } from "@/lib/seo";

export const revalidate = 300;

type Params = { section: string[] };

function subpage(section: string[]) {
  const slug = section[0];
  if (!slug || section.length !== 1 || !isAboutSubpage(slug)) return null;
  return { slug, config: ABOUT_SUBPAGES[slug] };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { section } = await params;
  const current = subpage(section);
  if (!current) return { title: "About" };
  const title = `${current.config.title} | About`;
  const description = `${current.config.title} — INNOVASCI. Published only from approved company records.`;
  return {
    title,
    description,
    alternates: { canonical: `/about/${current.slug}` },
    openGraph: {
      type: "website",
      siteName: "INNOVASCI",
      title,
      description,
      url: `/about/${current.slug}`,
      images: [{ url: "/images/about/og-about.webp", alt: `${current.config.title} — INNOVASCI` }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function AboutSubpage({ params }: { params: Promise<Params> }) {
  const { section } = await params;
  const current = subpage(section);
  if (!current) notFound();

  const data = await getAboutData();
  const title = current.config.title;
  const groups = "peopleGroups" in current.config ? current.config.peopleGroups : undefined;
  const types = current.config.sections as readonly AboutSectionType[];

  return (
    <>
      <JsonLd data={buildAboutJsonLd({ title, route: `/about/${current.slug}`, subpage: title })} />
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs
            tone="dark"
            items={[{ label: "Home", href: "/" }, { label: "About", href: "/about" }, { label: title }]}
          />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">ABOUT INNOVASCI</p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
        </div>
      </section>
      <div className="py-12">
        <AboutSections data={data} types={types} peopleGroups={groups} />
      </div>
    </>
  );
}

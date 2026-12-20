import type { Metadata } from "next";
import { AboutLandingSections } from "@/components/about";
import { JsonLd } from "@/components/json-ld";
import { getAboutData, sectionForType } from "@/lib/about";
import { LEGAL_NAME, TAGLINE } from "@/lib/about-owner-text";
import { buildAboutJsonLd } from "@/lib/seo";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const revalidate = 300;

function contentText(value: unknown, key: string): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = (value as Record<string, unknown>)[key];
  return typeof item === "string" && item.trim() ? item.trim() : null;
}

function aboutTitle(seo: Record<string, unknown> | null): string {
  const value = seo?.title;
  return typeof value === "string" && value.trim() ? value.trim() : "About INNOVASCI";
}

export async function generateMetadata(): Promise<Metadata> {
  const data = await getAboutData();
  const seo = data.seo;
  const title = aboutTitle(seo);
  const description =
    (typeof seo?.description === "string" && seo.description.trim() ? seo.description.trim() : null)
    || contentText(sectionForType(data, "company_intro")?.content, "body")
    || contentText(sectionForType(data, "hero")?.content, "statement")
    || "Who INNOVASCI is, why it exists and how it is organized.";
  const canonical = typeof seo?.canonical_path === "string" && seo.canonical_path ? seo.canonical_path : "/about";
  const image = data.ogImageUrl;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      ...(image ? { images: [{ url: image, alt: `${title} — ${SITE_NAME}` }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function AboutPage() {
  const data = await getAboutData();
  const seo = data.seo;
  const title = aboutTitle(seo);
  const description =
    (typeof seo?.description === "string" && seo.description.trim() ? seo.description.trim() : null)
    || contentText(sectionForType(data, "company_intro")?.content, "body")
    || contentText(sectionForType(data, "hero")?.content, "statement");
  const headquarters = data.presence.find((row) => row.category === "headquarters") ?? null;

  return (
    <>
      <JsonLd
        data={buildAboutJsonLd({
          title,
          description,
          route: "/about",
          headquarters: headquarters ? { city: headquarters.city, country: headquarters.country } : null,
          legalName: LEGAL_NAME,
          logo: absoluteUrl("/brand/innovasci-logo.svg"),
          slogan: TAGLINE,
        })}
      />
      <AboutLandingSections data={data} breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]} />
    </>
  );
}

import type { Metadata } from "next";
import { AboutLandingSections } from "@/components/about";
import { JsonLd } from "@/components/json-ld";
import { getAboutData, sectionForType } from "@/lib/about";
import { buildAboutJsonLd } from "@/lib/seo";

export const revalidate = 300;

function contentText(value: unknown, key: string): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = (value as Record<string, unknown>)[key];
  return typeof item === "string" && item.trim() ? item.trim() : null;
}

export async function generateMetadata(): Promise<Metadata> {
  const data = await getAboutData();
  const seo = data.seo;
  const intro = sectionForType(data, "company_intro");
  const title = seo?.title?.trim() || "About InnovaSci AI Labs";
  const description =
    seo?.description?.trim()
    || contentText(intro?.content, "body")
    || contentText(sectionForType(data, "hero")?.content, "statement")
    || "Who InnovaSci AI Labs is, why it exists and how it is organized.";
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || "/about" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function AboutPage() {
  const data = await getAboutData();
  const seo = data.seo;
  const title = seo?.title?.trim() || "About InnovaSci AI Labs";
  const description =
    seo?.description?.trim()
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
        })}
      />
      <AboutLandingSections data={data} breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]} />
    </>
  );
}

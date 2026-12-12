import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { ResearchHub } from "@/components/research-hub";
import { getResearchLanding, getResearchSeo } from "@/lib/research";
import { buildResearchHubJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [landing, seo] = await Promise.all([getResearchLanding(), getResearchSeo()]);
  const institute = landing.sections.institute?.content;
  const instituteName =
    institute && typeof institute === "object" && !Array.isArray(institute) && typeof institute.institute_name === "string"
      ? institute.institute_name
      : "Research & Development";
  const title = seo?.title?.trim() || `${instituteName} | Research`;
  const description =
    seo?.description?.trim() ||
    "Explore departments, laboratories, research programs, projects, scientists, publications, technologies and partnerships from the InnovaSci Institute of Research & Development.";

  return {
    title,
    description,
    alternates: { canonical: seo?.canonical_path || "/research" },
    openGraph: { title, description, url: "/research", type: "website" },
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function ResearchPage() {
  const landing = await getResearchLanding();
  return (
    <>
      <JsonLd data={buildResearchHubJsonLd(landing)} />
      <ResearchHub landing={landing} />
    </>
  );
}

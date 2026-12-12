import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResearchListPage } from "@/components/research-list";
import { RESEARCH_LIST_SECTIONS, RESEARCH_SECTION_LABELS, type ResearchListSection } from "@/lib/research";

export const revalidate = 300;

export function generateStaticParams() {
  return RESEARCH_LIST_SECTIONS.map((section) => ({ section }));
}

function isResearchSection(value: string): value is ResearchListSection {
  return (RESEARCH_LIST_SECTIONS as readonly string[]).includes(value);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  if (!isResearchSection(section)) return {};
  const label = RESEARCH_SECTION_LABELS[section];
  return {
    title: `${label} | Research`,
    description: `Published ${label.toLowerCase()} from the InnovaSci Institute of Research & Development.`,
    alternates: { canonical: `/research/${section}` },
  };
}

export default async function ResearchSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (!isResearchSection(section)) notFound();
  return <ResearchListPage section={section} searchParams={query} />;
}

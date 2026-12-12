import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ProgramDetailView } from "@/components/program-detail";
import { getProgramDetail } from "@/lib/data";
import { buildProgramJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ platform: string; domain: string; program: string }>;
}): Promise<Metadata> {
  const { platform, domain, program } = await params;
  const detail = await getProgramDetail(platform, domain, program);
  if (!detail) return { title: "Program not found" };
  const title = detail.seo?.title?.trim() || detail.program.name || "Program";
  const description =
    detail.seo?.description?.trim() || detail.program.description?.trim() || undefined;
  const canonical =
    detail.seo?.canonical_path ||
    `/pipelines/${platform}/${domain}/${program}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "article" },
    robots: detail.seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function ProgramPage({
  params,
}: {
  params: Promise<{ platform: string; domain: string; program: string }>;
}) {
  const { platform, domain, program } = await params;
  const detail = await getProgramDetail(platform, domain, program);
  if (!detail) notFound();

  return (
    <>
      <JsonLd data={buildProgramJsonLd(
        detail.program,
        detail.platform,
        detail.pipeline,
        detail.seo?.structured_data_reviewed ?? false,
      )} />
      <ProgramDetailView detail={detail} />
    </>
  );
}

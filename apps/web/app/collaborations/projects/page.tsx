import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProjectCard } from "@/components/collaborations";
import { EmptyState } from "@/components/empty-state";
import { getProjects } from "@/lib/collaborations";

export const revalidate = 300;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUSES = ["active", "completed", "upcoming", "archived"] as const;

export const metadata: Metadata = {
  title: "Collaboration Projects",
  description: "Published InnovaSci collaboration projects by status.",
  alternates: { canonical: "/collaborations/projects" },
};

export default async function CollaborationProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = typeof params.status === "string" && STATUSES.includes(params.status as (typeof STATUSES)[number]) ? params.status : "";
  const projects = await getProjects(status || undefined);
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collaborations & Partnerships", href: "/collaborations" }, { label: "Projects" }]} />
      <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-deep">COLLABORATIONS & PARTNERSHIPS</p><h1 className="mt-3 text-4xl font-semibold text-ink">Collaboration Projects</h1><p className="mt-3 max-w-measure text-base leading-relaxed text-ink-muted">Status tabs use stored project state. No project is shown before its collaboration and partner are public.</p></div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project status">
        <Link role="tab" aria-selected={!status} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${!status ? "border-brand-deep bg-brand-deep text-white" : "border-line bg-white hover:bg-muted"}`} href="/collaborations/projects">All</Link>
        {STATUSES.map((item) => <Link key={item} role="tab" aria-selected={status === item} className={`rounded-full border px-3 py-1.5 text-sm font-semibold capitalize ${status === item ? "border-brand-deep bg-brand-deep text-white" : "border-line bg-white hover:bg-muted"}`} href={`/collaborations/projects?status=${item}`}>{item}</Link>)}
      </div>
      {projects.length === 0 ? <EmptyState title="No published projects" message="Published projects appear here once approved." /> : <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</ul>}
    </div>
  );
}

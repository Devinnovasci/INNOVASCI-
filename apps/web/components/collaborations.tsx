import Link from "next/link";
import type { CaseStudy, Collaboration, CollaborationProject, Partner } from "@/lib/collaborations";
import type { GraphCategory, GraphEdgeInput, GraphNodeInput } from "@/lib/graph";
import { layoutRelationshipGraph, truncateLabel } from "@/lib/graph";
import { EmptyState } from "./empty-state";

export function JsonProse({ value }: { value: unknown }) {
  if (typeof value === "string") return <p className="text-sm leading-relaxed text-ink-muted">{value}</p>;
  if (Array.isArray(value)) {
    return <ul className="mt-2 space-y-1 text-sm leading-relaxed text-ink-muted">{value.map((item, index) => <li key={index}><JsonProse value={item} /></li>)}</ul>;
  }
  if (value && typeof value === "object") {
    return (
      <dl className="mt-2 space-y-2">
        {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
          <div key={key}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{key.replaceAll("_", " ")}</dt>
            <dd><JsonProse value={item} /></dd>
          </div>
        ))}
      </dl>
    );
  }
  return null;
}

export function PartnerCard({ partner }: { partner: Partner }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-start gap-4">
        {partner.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={partner.logoUrl} alt={partner.logoAlt ?? `${partner.name} logo`} width={64} height={64} className="h-16 w-16 rounded-md border border-line object-contain p-1" />
        ) : null}
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{partner.partnerTypeName}</p>
          <h3 className="mt-1 text-lg font-semibold">
            {partner.destinationType === "external" && partner.website ? (
              <a className="hover:text-brand-deep" href={partner.website} target="_blank" rel="noopener noreferrer">{partner.name} ↗<span className="sr-only"> (opens the official partner website in a new tab)</span></a>
            ) : (
              <Link className="hover:text-brand-deep" href={`/collaborations/partners/${partner.slug}`}>{partner.name}</Link>
            )}
          </h3>
          {partner.acronym ? <p className="text-xs text-ink-muted">{partner.acronym}</p> : null}
        </div>
      </div>
      {partner.shortDescription ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{partner.shortDescription}</p> : null}
      {partner.areaNames.length > 0 ? <ul className="mt-3 flex flex-wrap gap-2 text-xs text-ink-muted" aria-label="Collaboration areas">{partner.areaNames.map((area) => <li key={area} className="rounded-full bg-muted px-2.5 py-1">{area}</li>)}</ul> : null}
      <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-brand-deep">
        {partner.destinationType === "external" && partner.website ? (
          <a className="hover:text-brand-electric" href={partner.website} target="_blank" rel="noopener noreferrer">Visit official website ↗<span className="sr-only"> (opens in a new tab)</span></a>
        ) : (
          <Link className="hover:text-brand-electric" href={`/collaborations/partners/${partner.slug}`}>View partnership →</Link>
        )}
        {partner.destinationType !== "external" && partner.website ? <a className="hover:text-brand-electric" href={partner.website} target="_blank" rel="noopener noreferrer">Website ↗<span className="sr-only"> (opens in a new tab)</span></a> : null}
      </div>
    </li>
  );
}

export function CollaborationCard({ collaboration }: { collaboration: Collaboration }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{collaboration.modelName}{collaboration.areaName ? ` · ${collaboration.areaName}` : ""}</p>
      <h3 className="mt-1 text-lg font-semibold">{collaboration.title}</h3>
      <p className="mt-1 text-sm text-ink-muted">With <Link className="font-medium text-brand-deep hover:text-brand-electric" href={`/collaborations/partners/${collaboration.partnerSlug}`}>{collaboration.partnerName}</Link></p>
      {collaboration.description ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{collaboration.description}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">{collaboration.startDate ? `Started ${collaboration.startDate}` : "Start date not recorded"} · {collaboration.collaborationStatus.replaceAll("_", " ")}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-muted">
        {collaboration.branchNames.map((name, index) => <Link key={`branch-${name}`} className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/branches#${collaboration.branchSlugs[index] ?? ""}`}>{name}</Link>)}
        {collaboration.platformNames.map((name, index) => <Link key={`platform-${name}`} className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/platforms/${collaboration.platformSlugs[index] ?? ""}`}>{name}</Link>)}
        {collaboration.researchSlug ? <Link className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/research/iird/projects`}>{collaboration.researchName ?? "Research"}</Link> : null}
        {collaboration.pipelineSlug ? <Link className="rounded-full bg-muted px-2.5 py-1 hover:text-brand-deep" href={`/pipelines`}>{collaboration.pipelineName ?? "Pipeline"}</Link> : null}
      </div>
    </li>
  );
}

export function RelationshipLinks({ collaborations }: { collaborations: Collaboration[] }) {
  const seen = new Set<string>();
  const links: Array<{ label: string; href: string }> = [];
  const add = (label: string, href: string) => {
    const key = `${label}|${href}`;
    if (!label || seen.has(key)) return;
    seen.add(key);
    links.push({ label, href });
  };
  for (const collaboration of collaborations) {
    collaboration.branchNames.forEach((name, index) => add(name, `/branches#${collaboration.branchSlugs[index] ?? ""}`));
    collaboration.platformNames.forEach((name, index) => add(name, `/platforms/${collaboration.platformSlugs[index] ?? ""}`));
    if (collaboration.researchSlug) add(collaboration.researchName ?? "Research project", `/research/iird/projects`);
    if (collaboration.pipelineSlug) add(collaboration.pipelineName ?? "Pipeline", "/pipelines");
  }
  if (links.length === 0) return <p className="text-sm text-ink-muted">No public branch, platform, research or pipeline links are recorded.</p>;
  return <ul className="flex flex-wrap gap-2 text-sm font-semibold text-brand-deep">{links.map((link) => <li key={`${link.label}-${link.href}`}><Link className="rounded-full border border-line bg-white px-3 py-1.5 hover:text-brand-electric" href={link.href}>{link.label} →</Link></li>)}</ul>;
}

export function ProjectCard({ project }: { project: CollaborationProject }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{project.modelName}{project.areaName ? ` · ${project.areaName}` : ""}</p>
      <h3 className="mt-1 text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/collaborations/projects/${project.slug}`}>{project.title}</Link></h3>
      <p className="mt-1 text-sm text-ink-muted">With <Link className="font-medium text-brand-deep hover:text-brand-electric" href={`/collaborations/partners/${project.partnerSlug}`}>{project.partnerName}</Link></p>
      {project.objective ? <p className="mt-3 text-sm leading-relaxed text-ink-muted">{project.objective}</p> : null}
      <p className="mt-3 text-xs text-ink-muted">{project.projectStatus.replaceAll("_", " ")}{project.startDate ? ` · Started ${project.startDate}` : ""}</p>
      {project.publicationTitles.length > 0 ? <p className="mt-2 text-xs text-ink-muted">Publications: {project.publicationTitles.join(", ")}</p> : null}
    </li>
  );
}

export function CaseStudyCard({ study }: { study: CaseStudy }) {
  return (
    <li className="rounded-lg border border-line bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-deep">{study.partnerName}</p>
      <h3 className="mt-1 text-lg font-semibold"><Link className="hover:text-brand-deep" href={`/collaborations/case-studies/${study.slug}`}>{study.title}</Link></h3>
      {study.seoDescription ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{study.seoDescription}</p> : null}
      <Link className="mt-3 inline-flex text-sm font-semibold text-brand-deep hover:text-brand-electric" href={`/collaborations/case-studies/${study.slug}`}>Read case study →</Link>
    </li>
  );
}

export function PartnerTimeline({ events }: { events: Array<Record<string, unknown>> }) {
  if (events.length === 0) {
    return <EmptyState title="No public timeline events yet" message="Public milestones appear only after approval." />;
  }
  return (
    <ol className="space-y-4 border-l border-line pl-5">
      {events.map((event) => (
        <li key={String(event.id)} className="relative">
          <span aria-hidden="true" className="absolute -left-[1.55rem] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-electric" />
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{String(event.event_date)} · {String(event.event_type).replaceAll("_", " ")}</p>
          {event.description ? <p className="mt-1 text-sm text-ink-muted">{String(event.description)}</p> : null}
        </li>
      ))}
    </ol>
  );
}

export function PartnershipEcosystem({ collaborations }: { collaborations: Collaboration[] }) {
  if (collaborations.length === 0) {
    return <EmptyState title="Partnership ecosystem will appear once published" message="Only published partners, collaborations, branches and platforms are connected here." />;
  }

  const categories: GraphCategory[] = [
    { slug: "partner", name: "PARTNERS", order: 1 },
    { slug: "area", name: "SCIENTIFIC AREAS", order: 2 },
    { slug: "branch", name: "BRANCHES", order: 3 },
    { slug: "platform", name: "PLATFORMS", order: 4 },
    { slug: "research", name: "RESEARCH", order: 5 },
    { slug: "pipeline", name: "PIPELINES", order: 6 },
  ];
  const nodes = new Map<string, GraphNodeInput>();
  const edges: GraphEdgeInput[] = [];
  for (const collaboration of collaborations) {
    const partnerId = `partner:${collaboration.partnerId}`;
    nodes.set(partnerId, { id: partnerId, slug: collaboration.partnerSlug, name: collaboration.partnerName, categorySlug: "partner", order: 0 });
    if (collaboration.areaSlug) {
      const areaId = `area:${collaboration.areaSlug}`;
      nodes.set(areaId, { id: areaId, slug: collaboration.areaSlug, name: collaboration.areaName ?? collaboration.areaSlug, categorySlug: "area", order: 0 });
      edges.push({ id: `${partnerId}-${areaId}`, from: partnerId, to: areaId, kind: "uses", label: collaboration.modelName });
    }
    collaboration.branchSlugs.forEach((slug, index) => {
      const id = `branch:${slug}`;
      nodes.set(id, { id, slug, name: collaboration.branchNames[index] ?? slug, categorySlug: "branch", order: 0 });
      edges.push({ id: `${partnerId}-${id}`, from: partnerId, to: id, kind: "uses", label: collaboration.modelName });
    });
    collaboration.platformSlugs.forEach((slug, index) => {
      const id = `platform:${slug}`;
      nodes.set(id, { id, slug, name: collaboration.platformNames[index] ?? slug, categorySlug: "platform", order: 0 });
      edges.push({ id: `${partnerId}-${id}`, from: partnerId, to: id, kind: "uses", label: collaboration.modelName });
    });
    if (collaboration.researchSlug) {
      const id = `research:${collaboration.researchSlug}`;
      nodes.set(id, { id, slug: collaboration.researchSlug, name: collaboration.researchName ?? collaboration.researchSlug, categorySlug: "research", order: 0 });
      edges.push({ id: `${partnerId}-${id}`, from: partnerId, to: id, kind: "related", label: collaboration.modelName });
    }
    if (collaboration.pipelineSlug) {
      const id = `pipeline:${collaboration.pipelineSlug}`;
      nodes.set(id, { id, slug: collaboration.pipelineSlug, name: collaboration.pipelineName ?? collaboration.pipelineSlug, categorySlug: "pipeline", order: 0 });
      edges.push({ id: `${partnerId}-${id}`, from: partnerId, to: id, kind: "related", label: collaboration.modelName });
    }
  }
  const layout = layoutRelationshipGraph([...nodes.values()], edges, categories);
  const hrefFor = (node: GraphNodeInput) => {
    if (node.categorySlug === "partner") return `/collaborations/partners/${node.slug}`;
    if (node.categorySlug === "area") return `/collaborations/areas/${node.slug}`;
    if (node.categorySlug === "branch") return "/branches";
    if (node.categorySlug === "research") return "/research/programs";
    if (node.categorySlug === "pipeline") return "/pipelines";
    return `/platforms/${node.slug}`;
  };

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-line bg-white p-3">
        <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="group" aria-labelledby="partnership-graph-title partnership-graph-desc" className="mx-auto h-auto min-w-[52rem] max-w-full">
          <title id="partnership-graph-title">Partnership ecosystem</title>
          <desc id="partnership-graph-desc">{`${nodes.size} published partner, area, branch and platform nodes with ${edges.length} collaboration links. A text table follows.`}</desc>
          <defs><marker id="partnership-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--brand-blue)" /></marker></defs>
          {layout.categories.map((category) => <text key={category.slug} x={category.x} y={20} className="fill-[var(--text-muted)] text-[10px] font-semibold uppercase">{category.name}</text>)}
          {layout.edges.map((edge) => <path key={edge.id} d={edge.path} fill="none" stroke="var(--brand-blue)" strokeWidth={1.5} markerEnd="url(#partnership-arrow)" opacity={0.7} />)}
          {layout.nodes.map((node) => (
            <a key={node.id} href={hrefFor(node)}>
              <g>
                <rect x={node.x} y={node.y} width={node.width} height={node.height} rx={8} fill="var(--surface-muted)" stroke="var(--border-strong)" />
                <text x={node.x + 12} y={node.y + 21} className="fill-[var(--text)] text-[11px] font-semibold">{truncateLabel(node.name, 24)}</text>
                <text x={node.x + 12} y={node.y + 37} className="fill-[var(--text-muted)] text-[9px]">{node.categorySlug}</text>
              </g>
            </a>
          ))}
        </svg>
      </div>
      <details className="mt-4 rounded-lg border border-line bg-white p-4">
        <summary className="cursor-pointer rounded-sm text-sm font-semibold text-brand-deep">View as table</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Published partnership links</caption>
            <thead><tr className="border-b border-line"><th className="py-2 pr-4" scope="col">Partner</th><th className="py-2 pr-4" scope="col">Relationship</th><th className="py-2" scope="col">Connected record</th></tr></thead>
            <tbody>
              {edges.map((edge) => {
                const from = layout.nodes.find((node) => node.id === edge.from);
                const to = layout.nodes.find((node) => node.id === edge.to);
                return <tr key={`table-${edge.id}`} className="border-b border-line last:border-0"><td className="py-2 pr-4">{from?.name}</td><td className="py-2 pr-4 text-ink-muted">{edge.label}</td><td className="py-2">{to?.name}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

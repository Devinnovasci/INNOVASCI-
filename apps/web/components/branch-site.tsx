import Link from "next/link";
import type { ReactNode } from "react";
import type { Page, PageSection } from "@innovasci/db";
import type { BranchNavItem, BranchSite, PharmaTopic } from "@/lib/branch-sites";
import { Breadcrumbs } from "./breadcrumbs";
import { EmptyState } from "./empty-state";

function sectionData(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function items(data: Record<string, unknown>): Array<{ label: string; description: string; href?: string }> {
  const value = data.items;
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const record = entry as Record<string, unknown>;
    const label = typeof record.label === "string" ? record.label.trim() : "";
    if (!label) return [];
    return [
      {
        label,
        description: typeof record.description === "string" ? record.description : "",
        href: typeof record.href === "string" && record.href.startsWith("/") ? record.href : undefined,
      },
    ];
  });
}

export function BranchNav({ site, nav, currentRoute }: { site: BranchSite; nav: BranchNavItem[]; currentRoute: string }) {
  if (nav.length === 0) return null;
  const groups = nav.reduce<Record<string, BranchNavItem[]>>((acc, item) => {
    const key = item.groupLabel?.trim() || "Explore";
    acc[key] = [...(acc[key] ?? []), item];
    return acc;
  }, {});

  return (
    <nav aria-label={`${site.name} sections`} className="border-b border-line bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-x-5 gap-y-2 py-4">
          {Object.entries(groups).map(([group, entries]) => (
            <div key={group} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {Object.keys(groups).length > 1 ? (
                <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-ink-muted">{group}</span>
              ) : null}
              {entries.map((item) => {
                const active = item.route === currentRoute;
                return (
                  <Link
                    key={item.id}
                    href={item.route}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric ${
                      active ? "text-brand-deep" : "text-ink-muted hover:text-brand-deep"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}

function SectionBody({ section }: { section: PageSection }) {
  const data = sectionData(section.data);
  const heading = text(data, "heading") || text(data, "title");
  const body = text(data, "body");
  const entries = items(data);

  if (section.type === "hero") return null;

  return (
    <section className="space-y-4">
      {heading ? <h2 className="text-2xl font-semibold text-ink">{heading}</h2> : null}
      {body ? <p className="max-w-measure whitespace-pre-line text-base leading-relaxed text-ink-muted">{body}</p> : null}
      {entries.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <li key={`${entry.label}-${entry.href ?? ""}`} className="rounded-lg border border-line bg-white p-5">
              {entry.href ? (
                <Link href={entry.href} className="font-semibold text-brand-deep hover:text-brand-electric">
                  {entry.label}
                </Link>
              ) : (
                <p className="font-semibold text-ink">{entry.label}</p>
              )}
              {entry.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{entry.description}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function BranchPageFrame({
  site,
  page,
  sections,
  nav,
  currentRoute,
  children,
  aside,
}: {
  site: BranchSite;
  page: Pick<Page, "title">;
  sections: PageSection[];
  nav: BranchNavItem[];
  currentRoute: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const hero = sections.find((section) => section.type === "hero");
  const heroData = sectionData(hero?.data);
  const heroBody = text(heroData, "body");
  const visibleSections = sections.filter((section) => section.type !== "hero");

  return (
    <>
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs
            tone="dark"
            items={[{ label: "Home", href: "/" }, { label: site.name, href: site.internalRoute ?? "/branches" }, { label: page.title }]}
          />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-brand-cyan">
            {site.shortName ?? site.name}
          </p>
          <h1 className="mt-3 max-w-4xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">{page.title}</h1>
          {heroBody ? <p className="mt-5 max-w-measure text-base leading-relaxed text-white/80">{heroBody}</p> : null}
        </div>
      </section>
      <BranchNav site={site} nav={nav} currentRoute={currentRoute} />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:px-8">
        <div className="space-y-12">
          {visibleSections.map((section) => (
            <SectionBody key={section.id} section={section} />
          ))}
          {visibleSections.length === 0 && !children ? (
            <EmptyState
              title="Content will be published when confirmed"
              message="This page has no approved content yet. It stays empty rather than showing placeholder copy."
            />
          ) : null}
          {children}
        </div>
        <aside className="space-y-6">{aside}</aside>
      </div>
    </>
  );
}

export function TopicGrid({ topics, emptyTitle, emptyMessage }: { topics: PharmaTopic[]; emptyTitle: string; emptyMessage: string }) {
  if (topics.length === 0) return <EmptyState title={emptyTitle} message={emptyMessage} />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {topics.map((topic) => (
        <li key={topic.id} className="rounded-lg border border-line bg-white p-5">
          <p className="font-semibold text-ink">{topic.label}</p>
          {topic.description ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{topic.description}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export function EntityList({
  items,
  emptyTitle,
  emptyMessage,
}: {
  items: Array<{ id: string; href: string; title: string; meta?: string | null; summary?: string | null }>;
  emptyTitle: string;
  emptyMessage: string;
}) {
  if (items.length === 0) return <EmptyState title={emptyTitle} message={emptyMessage} />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-lg border border-line bg-white p-5">
          <Link href={item.href} className="text-lg font-semibold text-brand-deep hover:text-brand-electric">
            {item.title}
          </Link>
          {item.meta ? <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">{item.meta}</p> : null}
          {item.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.summary}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export function DetailFacts({ facts }: { facts: Array<{ label: string; value: string | null | undefined }> }) {
  const visible = facts.filter((fact) => fact.value);
  if (visible.length === 0) return null;
  return (
    <dl className="grid gap-3 rounded-lg border border-line bg-muted p-5 sm:grid-cols-2">
      {visible.map((fact) => (
        <div key={fact.label}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{fact.label}</dt>
          <dd className="mt-1 text-sm text-ink">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LifecycleLanes({ stages }: { stages: Array<Record<string, unknown>> }) {
  if (stages.length === 0) {
    return <EmptyState title="Lifecycle will be published when confirmed" message="No lifecycle stage is published yet." />;
  }
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {stages.map((stage) => (
        <li key={String(stage.id ?? stage.key)} className="rounded-lg border border-line bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-electric">{String(stage.lane ?? "stage")}</p>
          <p className="mt-1 font-semibold text-ink">{String(stage.label ?? stage.key)}</p>
          {stage.description ? <p className="mt-1 text-sm text-ink-muted">{String(stage.description)}</p> : null}
          {typeof stage.asset_count === "number" ? (
            <p className="mt-2 text-xs text-ink-muted">{stage.asset_count} confirmed asset(s)</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export function BranchSidebar({ site, note }: { site: BranchSite; note?: string }) {
  return (
    <div className="space-y-4 rounded-lg border border-line bg-white p-5 text-sm">
      <p className="font-semibold text-ink">{site.name}</p>
      {site.shortDescription || site.tagline ? (
        <p className="text-ink-muted">{site.shortDescription ?? site.tagline}</p>
      ) : null}
      <p className="text-xs leading-relaxed text-ink-muted">
        {note ?? "Content is published only after approval. Empty sections stay empty until confirmed."}
      </p>
      <Link href="/branches" className="inline-flex font-semibold text-brand-deep hover:text-brand-electric">
        All branches →
      </Link>
    </div>
  );
}

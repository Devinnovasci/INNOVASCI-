import Link from "next/link";
import type { ContentCategory } from "@innovasci/db";
import type { AboutMenuGroup } from "@/lib/about";
import type { BenchmarkDomain } from "@/lib/benchmarks";
import type { BranchGroup } from "@/lib/branches";
import type { MenuCategory, PipelineMenuItem } from "@/lib/data";
import { NAV_ITEMS, type NavItem } from "@/lib/site";
import { BranchTrackedLink } from "./branch-tracked-link";
import { Logo } from "./logo";
import { NavActive } from "./nav-active";
import { NavKeyboard } from "./nav-keyboard";

function MegaMenu({ categories, compact = false }: { categories: MenuCategory[]; compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,74rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      {categories.length === 0 ? (
        <p className="text-sm text-ink-muted">No published platforms yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-6">
          {categories.map((category) => (
            <div key={category.id}>
              <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">
                <Link
                  href={`/platforms?category=${encodeURIComponent(category.slug)}`}
                  className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {category.name}
                </Link>
              </p>
              <ul className="mt-3 space-y-2">
                {category.platforms.map((platform) => (
                  <li key={platform.id}>
                    <Link
                      href={`/platforms/${platform.slug}`}
                      className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      {platform.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <Link
          href="/platforms"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ALL PLATFORMS →
        </Link>
      </div>
    </div>
  );
}

function PipelinesMegaMenu({
  items,
  compact = false,
}: {
  items: PipelineMenuItem[];
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,54rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">Pipelines will be published here once confirmed.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-6">
          {items.map((platform) => (
            <div key={platform.platformSlug}>
              <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">
                <Link
                  href={`/pipelines/${platform.platformSlug}`}
                  className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {platform.platformName} Pipeline
                </Link>
              </p>
              <ul className="mt-3 space-y-2">
                {platform.pipelines.map((pipeline) => {
                  const href = pipeline.domainSlug
                    ? `/pipelines/${platform.platformSlug}/${pipeline.domainSlug}`
                    : `/pipelines/${platform.platformSlug}`;
                  return (
                    <li key={pipeline.id}>
                      <Link
                        href={href}
                        className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                      >
                        {pipeline.domain ?? pipeline.name}
                        {pipeline.endProductType ? (
                          <span className="block text-xs font-normal text-ink-muted">
                            {pipeline.endProductType}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <Link
          href="/pipelines"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ALL PIPELINES →
        </Link>
      </div>
    </div>
  );
}


function BenchmarksMegaMenu({ domains, compact = false }: { domains: BenchmarkDomain[]; compact?: boolean }) {
  const links = [
    ["Overview", "/benchmarks"],
    ["Explorer", "/benchmarks/explorer"],
    ["Leaderboard", "/benchmarks/leaderboard"],
    ["Methodology", "/benchmarks/methodology"],
    ["Submit a Model", "/benchmarks/submit"],
  ] as const;
  return (
    <div
      data-benchmark-menu
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,58rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-6">
        {domains.map((domain) => (
          <div key={domain.id}>
            <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">
              <Link href={`/benchmarks/explorer?domain=${encodeURIComponent(domain.slug)}`} className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
                {domain.name}
              </Link>
            </p>
            <ul className="mt-3 space-y-2">
              {domain.categories.slice(0, 6).map((category) => (
                <li key={category.id}>
                  <Link href={`/benchmarks/explorer?domain=${encodeURIComponent(domain.slug)}&category=${encodeURIComponent(category.slug)}`} className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">CROSS-DOMAIN</p>
          <ul className="mt-3 space-y-2">
            {links.map(([label, href]) => (
              <li key={href}><Link href={href} className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">{label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      {domains.length === 0 ? <p className="mt-4 text-sm text-ink-muted">Benchmark domains appear here once published.</p> : null}
      <div className="mt-5 border-t border-line pt-4">
        <Link href="/benchmarks" className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">VIEW ALL BENCHMARKS →</Link>
      </div>
    </div>
  );
}

function mediaCategoryHref(category: ContentCategory): string {
  switch (category.content_type) {
    case "news":
    case "press_release":
      return "/media-insights/news";
    case "insight":
      return "/media-insights/insights";
    case "media_coverage":
      return "/media-insights/coverage";
    case "event":
      return "/media-insights/events";
    case "press_resource":
      return "/media-insights/press";
    case "media_asset":
      return "/media-insights/design-kit";
    default:
      return "/media-insights/publications";
  }
}

function BranchesMegaMenu({ groups, compact = false }: { groups: BranchGroup[]; compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,60rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      {groups.length === 0 ? (
        <p className="text-sm text-ink-muted">Branches will be published here.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-6">
          {groups.map((group) => (
            <div key={group.id}>
              <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">
                <Link
                  href="/branches"
                  className="rounded-sm hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {group.name}
                </Link>
              </p>
              <ul className="mt-3 space-y-2">
                {group.branches.map((branch) => (
                  <li key={branch.id}>
                    {branch.destinationType === "EXTERNAL" && branch.launchStatus !== "live" ? (
                      <span className="block text-sm font-medium text-ink-muted" aria-disabled="true">
                        {branch.name} <span className="ml-1 rounded-full border border-line px-2 py-0.5 text-2xs uppercase tracking-wide">Launching soon</span>
                      </span>
                    ) : branch.destinationType === "EXTERNAL" && branch.externalUrl ? (
                      <BranchTrackedLink
                        id={branch.id}
                        href={branch.externalUrl}
                        external
                        newTab={branch.launchBehavior === "new_tab"}
                        className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                      >
                        {branch.name} <span aria-hidden="true">↗</span>
                        {branch.launchBehavior === "new_tab" ? (
                          <span className="sr-only"> (opens in a new tab)</span>
                        ) : null}
                      </BranchTrackedLink>
                    ) : branch.internalRoute ? (
                      <BranchTrackedLink
                        id={branch.id}
                        href={branch.internalRoute}
                        external={false}
                        className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                      >
                        {branch.name} <span aria-hidden="true">→</span>
                      </BranchTrackedLink>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <Link
          href="/branches"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ALL BRANCHES →
        </Link>
      </div>
    </div>
  );
}

function MediaMegaMenu({ categories, compact = false }: { categories: ContentCategory[]; compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,46rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      {categories.length === 0 ? (
        <p className="text-sm text-ink-muted">Media &amp; Insights categories will be published here.</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={mediaCategoryHref(category)}
                className="block rounded-sm text-sm font-semibold text-ink hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <Link
          href="/media-insights"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ALL MEDIA &amp; INSIGHTS →
        </Link>
      </div>
    </div>
  );
}


function AboutMegaMenu({ groups, compact = false }: { groups: AboutMenuGroup[]; compact?: boolean }) {
  return (
    <div
      data-about-menu
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,60rem)] rounded-xl border border-line-subtle bg-white p-6 shadow-lg"
      }
    >
      {groups.length === 0 ? (
        <p className="text-sm text-ink-muted">About navigation will be published here.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-6">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">{group.label}</p>
              <ul className="mt-3 space-y-2">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.route}
                      className="block rounded-sm text-sm font-normal leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <Link
          href="/about"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider text-brand-deep transition-colors hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ABOUT INNOVASCI →
        </Link>
      </div>
    </div>
  );
}

function DesktopNav({
  navItems,
  categories,
  pipelineMenu,
  branchMenu,
  mediaMenu,
  aboutMenu,
  benchmarkMenu,
}: {
  navItems: NavItem[];
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
  branchMenu: BranchGroup[];
  mediaMenu: ContentCategory[];
  aboutMenu: AboutMenuGroup[];
  benchmarkMenu: BenchmarkDomain[];
}) {
  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {navItems.map((item) => {
          if (item.megaMenu === "about") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <AboutMegaMenu groups={aboutMenu} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "platforms") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <MegaMenu categories={categories} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "pipelines") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <PipelinesMegaMenu items={pipelineMenu} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "branches") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <BranchesMegaMenu groups={branchMenu} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "benchmarks") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <BenchmarksMegaMenu domains={benchmarkMenu} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "media") {
            return (
              <li key={item.href} data-nav-href={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-2xs">▼</span>
                  </summary>
                  <MediaMegaMenu categories={mediaMenu} />
                </details>
              </li>
            );
          }
          return (
            <li key={item.href} data-nav-href={item.href}>
              <Link
                href={item.href}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium leading-normal tracking-tight text-ink transition-colors hover:bg-muted hover:text-brand-deep data-[active=true]:bg-muted data-[active=true]:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MobileNav({
  navItems,
  categories,
  pipelineMenu,
  branchMenu,
  mediaMenu,
  aboutMenu,
  benchmarkMenu,
}: {
  navItems: NavItem[];
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
  branchMenu: BranchGroup[];
  mediaMenu: ContentCategory[];
  aboutMenu: AboutMenuGroup[];
  benchmarkMenu: BenchmarkDomain[];
}) {
  return (
    <details className="lg:hidden">
      <summary className="btn btn-secondary btn-sm cursor-pointer list-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
        Menu
      </summary>
      <nav aria-label="Primary mobile" className="absolute left-0 right-0 top-full z-50 max-h-[80vh] overflow-y-auto border-b border-line bg-white p-4 shadow-lg">
        <ul className="space-y-1">
          {navItems.map((item) => {
            if (item.megaMenu === "about") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <AboutMegaMenu groups={aboutMenu} compact />
                  </details>
                </li>
              );
            }
            if (item.megaMenu === "platforms") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <MegaMenu categories={categories} compact />
                  </details>
                </li>
              );
            }
            if (item.megaMenu === "pipelines") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <PipelinesMegaMenu items={pipelineMenu} compact />
                  </details>
                </li>
              );
            }
            if (item.megaMenu === "branches") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <BranchesMegaMenu groups={branchMenu} compact />
                  </details>
                </li>
              );
            }
            if (item.megaMenu === "benchmarks") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <BenchmarksMegaMenu domains={benchmarkMenu} compact />
                  </details>
                </li>
              );
            }
            if (item.megaMenu === "media") {
              return (
                <li key={item.href} data-nav-href={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <MediaMegaMenu categories={mediaMenu} compact />
                  </details>
                </li>
              );
            }
            return (
              <li key={item.href} data-nav-href={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-md px-2 py-2 text-sm font-semibold hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </details>
  );
}

export function SiteHeader({
  navItems = NAV_ITEMS,
  categories,
  pipelineMenu,
  branchMenu,
  mediaMenu,
  aboutMenu,
  benchmarkMenu,
}: {
  navItems?: NavItem[];
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
  branchMenu: BranchGroup[];
  mediaMenu: ContentCategory[];
  aboutMenu: AboutMenuGroup[];
  benchmarkMenu: BenchmarkDomain[];
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line-subtle bg-white/90 backdrop-blur">
      <NavKeyboard />
      <NavActive />
      <div className="mx-auto flex max-w-layout items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <DesktopNav navItems={navItems} categories={categories} pipelineMenu={pipelineMenu} branchMenu={branchMenu} mediaMenu={mediaMenu} aboutMenu={aboutMenu} benchmarkMenu={benchmarkMenu} />
          <MobileNav navItems={navItems} categories={categories} pipelineMenu={pipelineMenu} branchMenu={branchMenu} mediaMenu={mediaMenu} aboutMenu={aboutMenu} benchmarkMenu={benchmarkMenu} />
        </div>
      </div>
    </header>
  );
}

import Link from "next/link";
import type { MenuCategory, PipelineMenuItem } from "@/lib/data";
import { NAV_ITEMS } from "@/lib/site";
import { Logo } from "./logo";

function MegaMenu({ categories, compact = false }: { categories: MenuCategory[]; compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "mt-2 space-y-4 border-l border-line pl-4"
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,74rem)] rounded-lg border border-line bg-white p-6 shadow-xl"
      }
    >
      {categories.length === 0 ? (
        <p className="text-sm text-ink-muted">No published platforms yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-6">
          {categories.map((category) => (
            <div key={category.id}>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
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
                      className="block rounded-sm text-sm font-medium text-ink hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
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
          className="inline-flex rounded-sm text-sm font-semibold text-brand-deep hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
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
          : "absolute left-0 top-full z-50 mt-2 w-[min(92vw,54rem)] rounded-lg border border-line bg-white p-6 shadow-xl"
      }
    >
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">Pipelines will be published here once confirmed.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-6">
          {items.map((platform) => (
            <div key={platform.platformSlug}>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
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
                        className="block rounded-sm text-sm font-medium text-ink hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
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
          className="inline-flex rounded-sm text-sm font-semibold text-brand-deep hover:text-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
        >
          VIEW ALL PIPELINES →
        </Link>
      </div>
    </div>
  );
}


function DesktopNav({
  categories,
  pipelineMenu,
}: {
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
}) {
  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          if (item.megaMenu === "platforms") {
            return (
              <li key={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-semibold text-ink hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-[0.6rem]">▼</span>
                  </summary>
                  <MegaMenu categories={categories} />
                </details>
              </li>
            );
          }
          if (item.megaMenu === "pipelines") {
            return (
              <li key={item.href} className="relative">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1 rounded-md px-2.5 py-2 text-xs font-semibold text-ink hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                    {item.label}
                    <span aria-hidden="true" className="text-[0.6rem]">▼</span>
                  </summary>
                  <PipelinesMegaMenu items={pipelineMenu} />
                </details>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block rounded-md px-2.5 py-2 text-xs font-semibold text-ink hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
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
  categories,
  pipelineMenu,
}: {
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
}) {
  return (
    <details className="lg:hidden">
      <summary className="cursor-pointer list-none rounded-md border border-line px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
        Menu
      </summary>
      <nav aria-label="Primary mobile" className="absolute left-0 right-0 top-full z-50 border-b border-line bg-white p-4 shadow-lg">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            if (item.megaMenu === "platforms") {
              return (
                <li key={item.href}>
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
                <li key={item.href}>
                  <details>
                    <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric [&::-webkit-details-marker]:hidden">
                      {item.label}
                    </summary>
                    <PipelinesMegaMenu items={pipelineMenu} compact />
                  </details>
                </li>
              );
            }
            return (
              <li key={item.href}>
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
  categories,
  pipelineMenu,
}: {
  categories: MenuCategory[];
  pipelineMenu: PipelineMenuItem[];
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Logo />
        <div className="ml-auto flex items-center gap-2">
          <DesktopNav categories={categories} pipelineMenu={pipelineMenu} />
          <MobileNav categories={categories} pipelineMenu={pipelineMenu} />
        </div>
      </div>
    </header>
  );
}

import Link from "next/link";
import type { MenuCategory } from "@/lib/data";
import { NAV_ITEMS, SITE_NAME } from "@/lib/site";

export function SiteFooter({ categories }: { categories: MenuCategory[] }) {
  return (
    <footer className="mt-20 border-t border-line bg-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div>
          <p className="text-base font-semibold text-ink">{SITE_NAME}</p>
          <p className="mt-2 max-w-measure text-sm text-ink-muted">
            Scientific platforms, pipelines and research programs. Published content only.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink">Platforms</h2>
          {categories.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No published platform categories yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/platforms?category=${encodeURIComponent(category.slug)}`}
                    className="rounded-sm text-sm text-ink-muted hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink">Site</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-sm text-sm text-ink-muted hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
      </div>
    </footer>
  );
}

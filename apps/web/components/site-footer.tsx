import Link from "next/link";
import type { MenuCategory } from "@/lib/data";
import type { FooterGroup } from "@/lib/home";
import { NAV_ITEMS, SITE_NAME, type NavItem } from "@/lib/site";

function LinkList({ links }: { links: Array<{ id: string; label: string; href: string }> }) {
  return (
    <ul className="mt-3 space-y-2">
      {links.map((link) => (
        <li key={link.id}>
          <Link
            href={link.href}
            className="rounded-sm text-sm leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SiteFooter({
  categories,
  groups = [],
  navItems = NAV_ITEMS,
}: {
  categories: MenuCategory[];
  groups?: FooterGroup[];
  navItems?: NavItem[];
}) {
  return (
    <footer className="mt-20 border-t border-line-subtle bg-surface-muted">
      <div className="mx-auto grid max-w-layout gap-10 px-4 py-14 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <p className="type-subheading text-ink">{SITE_NAME}</p>
          <p className="mt-2 max-w-measure text-sm leading-relaxed text-ink-muted">
            Scientific platforms, pipelines and research programs. Published content only.
          </p>
        </div>

        {groups.map((group) => (
          <div key={group.id}>
            <h2 className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">{group.title}</h2>
            {group.links.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">No links published yet.</p>
            ) : (
              <LinkList links={group.links} />
            )}
          </div>
        ))}
        <div>
          <h2 className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">Platforms</h2>
          {categories.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No published platform categories yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/platforms?category=${encodeURIComponent(category.slug)}`}
                    className="rounded-sm text-sm leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {groups.length === 0 ? (
          <div>
            <h2 className="text-2xs font-semibold uppercase tracking-wider text-ink-subtle">Site</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="rounded-sm text-sm leading-snug text-ink-muted transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
      </div>
    </footer>
  );
}

import Link from "next/link";
import type { MenuCategory } from "@/lib/data";

export function EcosystemTree({ categories }: { categories: MenuCategory[] }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {categories.map((category) => (
        <li key={category.id} className="rounded-lg border border-line bg-white p-5">
          <h3 className="text-sm font-semibold text-ink">{category.name}</h3>
          <ul className="mt-3 space-y-2 border-l border-line pl-4">
            {category.platforms.map((platform) => (
              <li key={platform.id} className="relative">
                <span aria-hidden="true" className="absolute -left-4 top-2 h-px w-3 bg-line" />
                <Link
                  href={`/platforms/${platform.slug}`}
                  className="rounded-sm text-sm text-ink-muted hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
                >
                  {platform.name}
                  {platform.acronym ? <span className="ml-2 text-xs">({platform.acronym})</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

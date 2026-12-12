import type { MenuCategory } from "@/lib/data";
import { filtersToQuery, type PlatformFilters as Filters } from "@/lib/filters";
import { PLATFORM_TYPE_LABELS, PLATFORM_TYPES } from "@/lib/site";

export function PlatformFilters({
  categories,
  filters,
}: {
  categories: MenuCategory[];
  filters: Filters;
}) {
  return (
    <form method="get" action="/platforms" role="search" aria-label="Search and filter platforms" className="rounded-lg border border-line bg-white p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <label htmlFor="platform-q" className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Search platforms
          </label>
          <input
            id="platform-q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Name, acronym or tagline"
            className="mt-2 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
          />
        </div>
        <div>
          <label htmlFor="platform-category" className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Category
          </label>
          <select
            id="platform-category"
            name="category"
            defaultValue={filters.category}
            className="mt-2 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="platform-type" className="block text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Platform type
          </label>
          <select
            id="platform-type"
            name="type"
            defaultValue={filters.type}
            className="mt-2 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
          >
            <option value="">All types</option>
            {PLATFORM_TYPES.map((type) => (
              <option key={type} value={type}>
                {PLATFORM_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col justify-end gap-3">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name="featured"
              value="true"
              defaultChecked={filters.featured}
              className="h-4 w-4 rounded border-line text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
            />
            Featured only
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white hover:bg-brand-electric focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric focus-visible:ring-offset-2"
            >
              Apply
            </button>
            <a
              href={`/platforms${filtersToQuery({})}`}
              className="rounded-md px-3 py-2 text-sm font-semibold text-ink-muted hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric"
            >
              Reset
            </a>
          </div>
        </div>
      </div>
    </form>
  );
}

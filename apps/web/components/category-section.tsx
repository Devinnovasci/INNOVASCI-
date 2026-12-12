import type { MenuCategory } from "@/lib/data";
import { PlatformCard } from "./platform-card";

export function CategorySection({ category }: { category: MenuCategory }) {
  return (
    <section id={`category-${category.slug}`} aria-labelledby={`category-${category.slug}-heading`} className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={`category-${category.slug}-heading`} className="text-xl font-semibold text-ink">
          {category.name}
        </h2>
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
          {category.platforms.length} {category.platforms.length === 1 ? "platform" : "platforms"}
        </p>
      </div>
      {category.description ? (
        <p className="mt-2 max-w-measure text-sm text-ink-muted">{category.description}</p>
      ) : null}
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {category.platforms.map((platform) => (
          <li key={platform.id}>
            <PlatformCard platform={platform} />
          </li>
        ))}
      </ul>
    </section>
  );
}

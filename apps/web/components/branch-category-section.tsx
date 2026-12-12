import type { BranchGroup } from "@/lib/branches";
import { BranchCard } from "./branch-card";

function gridClass(count: number): string {
  if (count <= 1) return "grid gap-4";
  if (count === 2) return "grid gap-4 md:grid-cols-2";
  return "grid gap-4 md:grid-cols-2 xl:grid-cols-3";
}

export function BranchCategorySection({ group }: { group: BranchGroup }) {
  return (
    <section
      id={`branch-category-${group.slug}`}
      aria-labelledby={`branch-category-${group.slug}-heading`}
      className="scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`branch-category-${group.slug}-heading`} className="text-xl font-semibold text-ink">
            {group.name}
          </h2>
          {group.tagline ? <p className="mt-1 text-sm font-medium text-brand-deep">{group.tagline}</p> : null}
        </div>
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
          {group.branches.length} {group.branches.length === 1 ? "entity" : "entities"}
        </p>
      </div>
      {group.description ? (
        <p className="mt-2 max-w-measure text-sm text-ink-muted">{group.description}</p>
      ) : null}
      <ul className={`mt-5 ${gridClass(group.branches.length)}`}>
        {group.branches.map((branch) => (
          <li key={branch.id}>
            <BranchCard branch={branch} />
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { BranchItem } from "@/lib/branches";
import { BranchLaunchLink } from "./branch-launch-link";

const ENTITY_LABELS: Record<BranchItem["entityType"], string> = {
  BRANCH: "Branch",
  INSTITUTE: "Institute",
  PLATFORM: "Platform",
  DIVISION: "Division",
};

const DESTINATION_LABELS: Record<BranchItem["destinationType"], string> = {
  INTERNAL: "Built-in",
  EXTERNAL: "Independent platform",
};

function monogram(branch: BranchItem): string {
  if (branch.shortName?.trim()) return branch.shortName.trim().slice(0, 6).toUpperCase();
  return branch.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function BranchCard({ branch }: { branch: BranchItem }) {
  const description = branch.shortDescription?.trim() || branch.tagline?.trim() || null;
  const launchingSoon = branch.destinationType === "EXTERNAL" && branch.launchStatus !== "live";
  const statusLabel = launchingSoon ? "Launching soon" : branch.status;
  const logo = branch.logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={branch.logoUrl}
      alt={branch.logoAlt ?? `${branch.name} logo`}
      className="h-full w-full bg-white object-contain p-1"
      loading="lazy"
    />
  ) : (
    <span aria-hidden="true">{monogram(branch)}</span>
  );

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white transition hover:border-brand-blue hover:shadow-md focus-within:ring-2 focus-within:ring-brand-electric">
      {branch.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={branch.thumbnailUrl}
          alt={branch.thumbnailAlt ?? `${branch.name} thumbnail`}
          className="h-36 w-full bg-muted object-cover"
          loading="lazy"
        />
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-brand-purple to-brand-blue text-xs font-bold text-white">
            {logo}
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold leading-tight text-ink group-hover:text-brand-deep">
              {branch.name}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              {branch.shortName ? <span className="font-semibold text-brand-deep">{branch.shortName}</span> : null}
              <span>{ENTITY_LABELS[branch.entityType]}</span>
              <span aria-hidden="true">·</span>
              <span>{DESTINATION_LABELS[branch.destinationType]}</span>
            </p>
          </div>
        </div>

        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{description}</p>
        ) : null}

        {branch.keyFocus.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${branch.name} key focus areas`}>
            {branch.keyFocus.map((focus) => (
              <li key={focus} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
                {focus}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <span className="rounded-full border border-line px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-ink-muted">
            {statusLabel}
          </span>
          <BranchLaunchLink
            id={branch.id}
            name={branch.name}
            destinationType={branch.destinationType}
            internalRoute={branch.internalRoute}
            externalUrl={branch.externalUrl}
            launchBehavior={branch.launchBehavior}
            launchStatus={branch.launchStatus}
            launchDate={branch.launchDate}
            ctaLabel={branch.ctaLabel}
          />
        </div>
      </div>
    </article>
  );
}

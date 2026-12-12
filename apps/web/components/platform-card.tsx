import Link from "next/link";
import type { PlatformListItem } from "@/lib/data";

function monogram(name: string, acronym: string | null): string {
  if (acronym?.trim()) return acronym.trim().slice(0, 4).toUpperCase();
  const cleaned = name.replace(/[™®]/g, "").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) return cleaned.slice(0, 2).toUpperCase();
  return words.slice(0, 3).map((word) => word[0]?.toUpperCase() ?? "").join("");
}

export function PlatformCard({ platform }: { platform: PlatformListItem }) {
  return (
    <article className="group h-full rounded-lg border border-line bg-white p-5 transition hover:border-brand-blue hover:shadow-md focus-within:ring-2 focus-within:ring-brand-electric">
      <Link
        href={`/platforms/${platform.slug}`}
        className="flex h-full flex-col rounded-md focus-visible:outline-none"
      >
        <div className="flex items-center gap-3">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-brand-purple to-brand-blue text-sm font-bold text-white">
            {monogram(platform.name, platform.acronym)}
            {platform.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={platform.logoUrl}
                alt={platform.logoAlt ?? `${platform.name} logo`}
                className="absolute inset-0 h-full w-full bg-white object-contain p-1"
                loading="lazy"
              />
            ) : null}
          </span>
          <h3 className="text-base font-semibold leading-tight text-ink group-hover:text-brand-deep">
            {platform.name}
          </h3>
        </div>
        {platform.tagline ? (
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{platform.tagline}</p>
        ) : null}
        <span className="mt-auto pt-4 text-xs font-semibold uppercase tracking-wide text-brand-deep">
          Explore platform →
        </span>
      </Link>
    </article>
  );
}

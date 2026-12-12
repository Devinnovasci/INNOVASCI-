import { PLATFORM_TYPES, type PlatformType } from "./site";

export type PlatformFilters = {
  q: string;
  category: string;
  type: PlatformType | "";
  featured: boolean;
};

export const EMPTY_FILTERS: PlatformFilters = {
  q: "",
  category: "",
  type: "",
  featured: false,
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parseFilters(searchParams: RawSearchParams): PlatformFilters {
  const q = single(searchParams.q).trim().slice(0, 120);
  const category = single(searchParams.category).trim().slice(0, 80);
  const rawType = single(searchParams.type).trim();
  const type = PLATFORM_TYPES.includes(rawType as PlatformType)
    ? (rawType as PlatformType)
    : "";
  const rawFeatured = single(searchParams.featured).toLowerCase();
  const featured = rawFeatured === "true" || rawFeatured === "1";

  return {
    q,
    category: /^[a-z0-9-]*$/.test(category) ? category : "",
    type,
    featured,
  };
}

export function hasActiveFilters(filters: PlatformFilters): boolean {
  return Boolean(filters.q || filters.category || filters.type || filters.featured);
}

export function filtersToQuery(filters: Partial<PlatformFilters>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.type) params.set("type", filters.type);
  if (filters.featured) params.set("featured", "true");
  const query = params.toString();
  return query ? `?${query}` : "";
}

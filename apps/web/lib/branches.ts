import "server-only";

import { unstable_cache } from "next/cache";
import {
  createPublicClient,
  type Page,
  type PageSection,
  type PublicBranch,
  type SeoMeta,
} from "@innovasci/db";

export const BRANCH_CACHE_SECONDS = 300;

export type BranchItem = {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  categoryTagline: string | null;
  categoryDescription: string | null;
  categoryOrder: number;
  entityType: NonNullable<PublicBranch["entity_type"]>;
  destinationType: NonNullable<PublicBranch["destination_type"]>;
  internalRoute: string | null;
  externalUrl: string | null;
  launchBehavior: NonNullable<PublicBranch["launch_behavior"]>;
  launchStatus: NonNullable<PublicBranch["launch_status"]>;
  launchDate: string | null;
  logoUrl: string | null;
  logoAlt: string | null;
  thumbnailUrl: string | null;
  thumbnailAlt: string | null;
  tagline: string | null;
  shortDescription: string | null;
  keyFocus: string[];
  ctaLabel: string | null;
  featured: boolean;
  displayOrder: number;
  status: NonNullable<PublicBranch["status"]>;
};

export type BranchGroup = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  displayOrder: number;
  branches: BranchItem[];
};

export type BranchesPage = {
  page: Page | null;
  sections: PageSection[];
  seo: SeoMeta | null;
  groups: BranchGroup[];
  branches: BranchItem[];
};

function publicUrl(bucket: string | null, path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !bucket || !path) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

function resolveExternalUrl(row: PublicBranch): string | null {
  if (row.external_url) return row.external_url;

  const genericKey = `BRANCH_EXTERNAL_URL_${(row.slug ?? "").toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`;
  const candidates = [
    genericKey,
    row.short_name === "ISOU" ? "ISOU_EXTERNAL_URL" : "",
    row.short_name === "ISOA" ? "ISOA_EXTERNAL_URL" : "",
  ].filter(Boolean);

  for (const key of candidates) {
    const value = process.env[key];
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol === "https:") return url.toString();
    } catch {
      console.error(`${key} is not a valid HTTPS URL`);
    }
  }
  return null;
}

function toItem(row: PublicBranch): BranchItem | null {
  if (
    !row.id ||
    !row.slug ||
    !row.name ||
    !row.category_id ||
    !row.category_slug ||
    !row.category_name ||
    !row.entity_type ||
    !row.destination_type ||
    !row.launch_behavior
  ) {
    return null;
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    categoryId: row.category_id,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    categoryTagline: row.category_tagline,
    categoryDescription: row.category_description,
    categoryOrder: row.category_display_order ?? 0,
    entityType: row.entity_type,
    destinationType: row.destination_type,
    internalRoute: row.internal_route,
    externalUrl: resolveExternalUrl(row),
    launchBehavior: row.launch_behavior,
    launchStatus:
      row.launch_status ?? (row.destination_type === "EXTERNAL" ? "launching_soon" : "live"),
    launchDate: row.launch_date,
    logoUrl: publicUrl(row.logo_bucket, row.logo_path),
    logoAlt: row.logo_alt,
    thumbnailUrl: publicUrl(row.thumbnail_bucket, row.thumbnail_path),
    thumbnailAlt: row.thumbnail_alt,
    tagline: row.tagline,
    shortDescription: row.short_description,
    keyFocus: row.key_focus ?? [],
    ctaLabel: row.cta_label,
    featured: row.featured ?? false,
    displayOrder: row.display_order ?? 0,
    status: row.status ?? "published",
  };
}

async function fetchBranchGroups(): Promise<BranchGroup[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("v_public_branches")
    .select("*")
    .order("category_display_order", { ascending: true })
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("v_public_branches read failed", error.message);
    return [];
  }

  const groups = new Map<string, BranchGroup>();
  for (const row of data ?? []) {
    const item = toItem(row);
    if (!item) continue;
    const group = groups.get(item.categoryId) ?? {
      id: item.categoryId,
      slug: item.categorySlug,
      name: item.categoryName,
      tagline: item.categoryTagline,
      description: item.categoryDescription,
      displayOrder: item.categoryOrder,
      branches: [],
    };
    group.branches.push(item);
    groups.set(item.categoryId, group);
  }

  return [...groups.values()].sort(
    (left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name),
  );
}

export const getBranchGroups = unstable_cache(fetchBranchGroups, ["branch-groups"], {
  revalidate: BRANCH_CACHE_SECONDS,
  tags: ["branches", "nav"],
});

export const getBranchMenu = getBranchGroups;

async function fetchBranchesPage(): Promise<BranchesPage> {
  const supabase = createPublicClient();
  const groups = await fetchBranchGroups();
  if (!supabase) return { page: null, sections: [], seo: null, groups, branches: [] };

  const { data: page, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", "branches")
    .maybeSingle();

  if (error) console.error("branches page read failed", error.message);
  if (!page) return { page: null, sections: [], seo: null, groups, branches: [] };

  const [sectionsResult, seoResult] = await Promise.all([
    supabase
      .from("page_sections")
      .select("*")
      .eq("page_id", page.id)
      .order("position", { ascending: true }),
    supabase
      .from("seo_meta")
      .select("*")
      .eq("content_type", "pages")
      .eq("content_id", page.id)
      .maybeSingle(),
  ]);

  return {
    page,
    sections: sectionsResult.data ?? [],
    seo: seoResult.data ?? null,
    groups,
    branches: groups.flatMap((group) => group.branches),
  };
}

export const getBranchesPage = unstable_cache(fetchBranchesPage, ["branches-page"], {
  revalidate: BRANCH_CACHE_SECONDS,
  tags: ["branches", "nav"],
});

export const SITE_NAME = "InnovaSci AI Labs";

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercelHost) return `https://${vercelHost}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl().replace(/\/$/, "");

export type NavItem = {
  label: string;
  href: string;
  megaMenu?: "platforms" | "pipelines" | "branches" | "media" | "about" | "benchmarks";
};

/** Locked information architecture (foundation §3). Labels and order are exact. */
export const NAV_ITEMS: NavItem[] = [
  { label: "HOME", href: "/" },
  { label: "ABOUT", href: "/about", megaMenu: "about" },
  { label: "PLATFORMS", href: "/platforms", megaMenu: "platforms" },
  { label: "PIPELINES", href: "/pipelines", megaMenu: "pipelines" },
  { label: "BRANCHES", href: "/branches", megaMenu: "branches" },
  { label: "RESEARCH", href: "/research" },
  { label: "MEDIA & INSIGHTS", href: "/media-insights", megaMenu: "media" },
  { label: "INVESTOR RELATIONS", href: "/investors" },
  { label: "COLLABORATIONS & PARTNERSHIPS", href: "/collaborations" },
  { label: "CAREERS", href: "/careers" },
  { label: "BENCHMARKS", href: "/benchmarks", megaMenu: "benchmarks" },
  { label: "CONTACT", href: "/contact" },
];

export const PLATFORM_TYPE_LABELS = {
  scientific_discovery: "Scientific discovery platform",
  compute_infrastructure: "Compute infrastructure platform",
  lab_automation: "Laboratory automation platform",
  model_development: "AI model development platform",
  model_serving: "AI model serving platform",
  simulation_virtual_lab: "Simulation and virtual laboratory platform",
  other: "Technology platform",
} as const;

export type PlatformType = keyof typeof PLATFORM_TYPE_LABELS;

export const PLATFORM_TYPES = Object.keys(PLATFORM_TYPE_LABELS) as PlatformType[];

export const RELATIONSHIP_LABELS = {
  provisions_compute: "provisions compute for",
  consumes_models: "consumes models through",
  serves_models: "serves models from",
  feeds_data: "feeds data to",
  executes_experiments: "executes experiments for",
  uses: "uses",
  produces_for: "produces outputs for",
  related: "related to",
} as const;

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

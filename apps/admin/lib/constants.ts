export const PLATFORM_TYPES = [
  "scientific_discovery",
  "compute_infrastructure",
  "lab_automation",
  "model_development",
  "model_serving",
  "simulation_virtual_lab",
  "other",
] as const;

export const PLATFORM_TYPE_LABELS: Record<string, string> = {
  scientific_discovery: "Scientific discovery",
  compute_infrastructure: "Compute infrastructure",
  lab_automation: "Lab automation",
  model_development: "Model development",
  model_serving: "Model serving",
  simulation_virtual_lab: "Simulation / virtual lab",
  other: "Other",
};

export const DESTINATION_TYPES = ["internal_page", "internal_route", "external_url"] as const;

export const CONTENT_STATUSES = ["draft", "in_review", "approved", "published", "archived"] as const;

export const RELATIONSHIP_KINDS = [
  "provisions_compute",
  "consumes_models",
  "serves_models",
  "feeds_data",
  "executes_experiments",
  "uses",
  "produces_for",
] as const;

export const RELATIONSHIP_LABELS: Record<string, string> = {
  provisions_compute: "provisions compute for",
  consumes_models: "consumes models from",
  serves_models: "serves models to",
  feeds_data: "feeds data to",
  executes_experiments: "executes experiments for",
  uses: "uses",
  produces_for: "produces for",
};

export const SENSITIVE_RELATIONSHIPS = new Set([
  "provisions_compute",
  "consumes_models",
  "serves_models",
  "feeds_data",
]);

export const PROGRAM_STATUSES = [
  "active",
  "paused",
  "completed",
  "partnered",
  "licensed",
  "discontinued",
  "confidential",
] as const;

export const PARTNERSHIP_STATUSES = [
  "internal",
  "strategic_partnership",
  "available_for_partnership",
  "available_for_licensing",
  "licensed",
  "confidential",
] as const;

export const PROGRAM_CONTENT_STATUSES = ["draft", "in_review", "approved", "published", "archived"] as const;

export const DOMAIN_METADATA_FIELDS: Record<string, Array<[string, string]>> = {
  therapeutic: [
    ["therapeutic_area", "Therapeutic area"],
    ["indication", "Indication"],
    ["target", "Molecular target"],
    ["modality", "Modality"],
    ["discovery_method", "Discovery method"],
    ["lead_candidate", "Lead candidate"],
    ["evidence", "Evidence summary"],
  ],
  agricultural: [
    ["agricultural_domain", "Agricultural domain"],
    ["target_seed_system", "Target crop / seed system"],
    ["trait_objective", "Trait objective"],
    ["application", "Application"],
    ["computational_studies", "Computational studies"],
    ["laboratory_studies", "Laboratory studies"],
    ["field_studies", "Field studies"],
    ["safety_regulatory", "Safety / regulatory status"],
    ["commercialization_status", "Commercialization status"],
  ],
  materials: [
    ["material_domain", "Materials domain"],
    ["material_application", "Application"],
    ["product_form", "Product form"],
    ["performance_metrics", "Performance metrics"],
  ],
};

export const COMMON_DOMAIN_METADATA_FIELDS: Array<[string, string]> = [
  ["overview", "Program overview"],
  ["scientific_rationale", "Scientific rationale"],
  ["computational_work", "Computational work"],
  ["experimental_validation", "Experimental validation"],
  ["data_evidence", "Data / evidence"],
  ["development_timeline", "Development timeline"],
];

export const BRANCH_ENTITY_TYPES = ["BRANCH", "INSTITUTE", "PLATFORM", "DIVISION"] as const;
export const BRANCH_DESTINATIONS = ["INTERNAL", "EXTERNAL"] as const;
export const BRANCH_LAUNCH_BEHAVIORS = ["same_tab", "new_tab"] as const;
export const BRANCH_LAUNCH_STATUSES = ["launching_soon", "live"] as const;

export const BRANCH_ENTITY_LABELS: Record<string, string> = {
  BRANCH: "Branch",
  INSTITUTE: "Institute",
  PLATFORM: "Platform",
  DIVISION: "Division",
};

export const BRANCH_DESTINATION_LABELS: Record<string, string> = {
  INTERNAL: "Built-in sub-website",
  EXTERNAL: "Independent external platform",
};

export const BRANCH_LAUNCH_STATUS_LABELS: Record<string, string> = {
  launching_soon: "Launching soon",
  live: "Live",
};

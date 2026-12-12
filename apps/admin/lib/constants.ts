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

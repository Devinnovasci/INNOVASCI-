export const RESEARCH_PROJECT_STATE_LABELS = {
  proposed: "Proposed",
  approved: "Approved",
  active: "Active",
  validation: "Validation",
  completed: "Completed",
  transferred: "Transferred",
  published: "Published",
  commercialized: "Commercialized",
} as const;

export const RESEARCHER_KIND_LABELS = {
  scientist: "Scientist",
  research_engineer: "Research Engineer",
  ai_researcher: "AI Researcher",
  computational_scientist: "Computational Scientist",
  laboratory_scientist: "Laboratory Scientist",
  research_fellow: "Research Fellow",
  research_leadership: "Research Leadership",
} as const;

export const PUBLICATION_TYPE_LABELS = {
  peer_reviewed: "Peer-reviewed article",
  preprint: "Preprint",
  conference_paper: "Conference paper",
  poster: "Poster",
  technical_report: "Technical report",
  white_paper: "White paper",
  research_brief: "Research brief",
} as const;

export const RESOURCE_TYPE_LABELS = {
  dataset: "Dataset",
  benchmark_dataset: "Benchmark dataset",
  scientific_benchmark: "Scientific benchmark",
  research_tool: "Research tool",
  protocol: "Protocol",
  computational_resource: "Computational resource",
  open_resource: "Open resource",
} as const;

export const RESOURCE_ACCESS_LABELS = {
  open: "Open access",
  restricted: "Restricted access",
  private: "Private",
} as const;

export const TECHNOLOGY_TYPE_LABELS = {
  scientific_technology: "Scientific technology",
  ai_model: "AI model",
  research_software: "Research software",
  algorithm: "Algorithm",
  platform: "Platform integration",
  prototype: "Prototype",
  technology_transfer: "Technology transfer",
} as const;

export const IP_TYPE_LABELS = {
  patent: "Patent",
  patent_application: "Patent application",
  licensed_technology: "Licensed technology",
  proprietary_technology: "Proprietary technology",
  technology_disclosure: "Technology disclosure",
} as const;

export const PARTNER_TYPE_LABELS = {
  university: "University",
  research_institute: "Research institute",
  pharmaceutical_company: "Pharmaceutical company",
  technology_company: "Technology company",
  government_public_institution: "Government or public institution",
  ngo_development_partner: "NGO or development partner",
  international_collaboration: "International collaboration",
} as const;

export function titleCaseEnum(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function labelFor(map: Record<string, string>, value: string | null | undefined, fallback = "Unknown"): string {
  if (!value) return fallback;
  return map[value] ?? titleCaseEnum(value);
}

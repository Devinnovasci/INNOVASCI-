/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { createClient } from "@supabase/supabase-js";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => any };

export const INVESTOR_GROUP_ROUTES = {
  "investment-thesis": "investment_thesis",
  "company-investment": "company_investment",
  governance: "governance",
  "funding-capital": "funding_capital",
  "esg-impact": "esg_impact",
  resources: "resources",
  "market-research": "market_research",
} as const;

export type InvestorGroupSlug = keyof typeof INVESTOR_GROUP_ROUTES;

export const INVESTOR_SECTION_ORDER = [
  "ir_hero",
  "ir_flow",
  "ir_thesis",
  "ir_company",
  "ir_governance",
  "ir_announcements",
  "ir_reports",
  "ir_funding",
  "ir_esg",
  "ir_resources",
  "ir_market",
  "ir_contact",
  "ir_data_room",
] as const;

export type InvestorSection = {
  id: string;
  type: string;
  position: number;
  data: Record<string, unknown>;
  status: string;
};

export type InvestorContent = {
  id: string;
  groupKey: string;
  sectionKey: string;
  title: string;
  body: unknown;
  displayOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  platforms: Array<{ id: string; slug: string; name: string }>;
};

export type InvestorAnnouncement = {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string | null;
  fullContent: unknown;
  publicationDate: string | null;
  featured: boolean;
  branchName: string | null;
  branchSlug: string | null;
  branchDestinationType: string | null;
  branchExternalUrl: string | null;
  platformName: string | null;
  platformSlug: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type InvestorDocument = {
  id: string;
  title: string;
  slug: string;
  type: string;
  publishedAt: string | null;
  externalUrl: string | null;
  storagePath: string | null;
};

export type FundingRound = {
  id: string;
  roundName: string;
  roundType: string | null;
  targetAmount: number | null;
  amountRaised: number | null;
  currency: string | null;
  roundDate: string | null;
  leadInvestor: string | null;
  participatingInvestors: string[];
  status: string;
  useOfFunds: unknown;
};

function client(): LooseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } }) as unknown as LooseClient;
}

async function rows(supabase: LooseClient, table: string, apply?: (query: any) => any): Promise<Row[]> {
  let query = supabase.from(table).select("*");
  if (apply) query = apply(query);
  const { data, error } = await query;
  if (error) {
    console.error(`investor query ${table} failed`, error.message);
    return [];
  }
  return (data ?? []) as Row[];
}

function content(row: Row, platforms: Row[] = []): InvestorContent {
  return {
    id: String(row.id),
    groupKey: String(row.group_key),
    sectionKey: String(row.section_key),
    title: String(row.title),
    body: row.body ?? null,
    displayOrder: Number(row.display_order ?? 0),
    seoTitle: row.seo_title ?? null,
    seoDescription: row.seo_description ?? null,
    platforms: platforms.filter((link) => link.content_id === row.id).map((link) => ({ id: String(link.platform_id), slug: String(link.platform_slug), name: String(link.platform_name) })),
  };
}

function announcement(row: Row): InvestorAnnouncement {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    summary: row.summary ?? null,
    fullContent: row.full_content ?? null,
    publicationDate: row.publication_date ?? null,
    featured: Boolean(row.featured),
    branchName: row.branch_name ?? null,
    branchSlug: row.branch_slug ?? null,
    branchDestinationType: row.branch_destination_type ?? null,
    branchExternalUrl: row.branch_external_url ?? null,
    platformName: row.platform_name ?? null,
    platformSlug: row.platform_slug ?? null,
    seoTitle: row.seo_title ?? null,
    seoDescription: row.seo_description ?? null,
  };
}

function documentRow(row: Row): InvestorDocument {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    type: String(row.type ?? row.doc_type ?? ""),
    publishedAt: row.published_at ?? null,
    externalUrl: row.external_url ?? null,
    storagePath: row.storage_path ?? null,
  };
}

function funding(row: Row): FundingRound {
  return {
    id: String(row.id),
    roundName: String(row.round_name),
    roundType: row.round_type ?? null,
    targetAmount: row.target_amount === null || row.target_amount === undefined ? null : Number(row.target_amount),
    amountRaised: row.amount_raised === null || row.amount_raised === undefined ? null : Number(row.amount_raised),
    currency: row.currency ?? null,
    roundDate: row.round_date ?? null,
    leadInvestor: row.lead_investor ?? null,
    participatingInvestors: row.participating_investors ?? [],
    status: String(row.status),
    useOfFunds: row.use_of_funds ?? null,
  };
}

export async function getInvestorLanding(): Promise<{
  page: Row | null;
  seo: Row | null;
  sections: InvestorSection[];
  content: InvestorContent[];
  announcements: InvestorAnnouncement[];
  reports: InvestorDocument[];
  corporateDocuments: InvestorDocument[];
  funding: FundingRound[];
  gated: Row[];
}> {
  const supabase = client();
  if (!supabase) return { page: null, seo: null, sections: [], content: [], announcements: [], reports: [], corporateDocuments: [], funding: [], gated: [] };
  const [pages, sections, contentRows, linkRows, announcementRows, reportRows, corporateRows, fundingRows, gated] = await Promise.all([
    rows(supabase, "pages", (q) => q.eq("slug", "investors").eq("status", "published").eq("is_visible", true).limit(1)),
    rows(supabase, "page_sections", (q) => q.order("position")),
    rows(supabase, "v_public_investor_content", (q) => q.order("display_order")),
    rows(supabase, "v_public_investor_content_platform_links", (q) => q.order("position")),
    rows(supabase, "v_public_announcements", (q) => q.order("featured", { ascending: false }).order("publication_date", { ascending: false }).limit(6)),
    rows(supabase, "v_public_report_presentations", (q) => q.order("published_at", { ascending: false })),
    rows(supabase, "v_public_corporate_documents", (q) => q.order("published_at", { ascending: false })),
    rows(supabase, "v_public_funding_rounds", (q) => q.order("round_date", { ascending: false })),
    rows(supabase, "enabled_gated_sections"),
  ]);
  const page = pages[0] ?? null;
  const pageSections = page ? sections.filter((section) => section.page_id === page.id) : [];
  return {
    page,
    seo: null,
    sections: pageSections.map((section) => ({ id: String(section.id), type: String(section.type), position: Number(section.position), data: section.data ?? {}, status: String(section.status) })),
    content: contentRows.map((row) => content(row, linkRows)),
    announcements: announcementRows.map(announcement),
    reports: reportRows.map(documentRow),
    corporateDocuments: corporateRows.map(documentRow),
    funding: fundingRows.map(funding),
    gated,
  };
}

export async function getInvestorGroup(slug: InvestorGroupSlug): Promise<{ content: InvestorContent[]; documents: InvestorDocument[]; page: Row | null }> {
  const supabase = client();
  const groupKey = INVESTOR_GROUP_ROUTES[slug];
  if (!supabase) return { content: [], documents: [], page: null };
  const [contentRows, linkRows, pages, documents] = await Promise.all([
    rows(supabase, "v_public_investor_content", (q) => q.eq("group_key", groupKey).order("display_order")),
    rows(supabase, "v_public_investor_content_platform_links", (q) => q.order("position")),
    rows(supabase, "pages", (q) => q.eq("slug", `investors-${slug}`).eq("status", "published").limit(1)),
    groupKey === "governance" ? rows(supabase, "v_public_corporate_documents", (q) => q.eq("doc_type", "corporate_policies")) : Promise.resolve([]),
  ]);
  return { content: contentRows.map((row) => content(row, linkRows)), documents: documents.map(documentRow), page: pages[0] ?? null };
}

export async function getAnnouncements(filters: { category?: string; year?: string; page?: number }): Promise<{ items: InvestorAnnouncement[]; total: number; page: number; pages: number; categories: string[]; years: string[] }> {
  const supabase = client();
  if (!supabase) return { items: [], total: 0, page: 1, pages: 0, categories: [], years: [] };
  const all = (await rows(supabase, "v_public_announcements", (q) => q.order("featured", { ascending: false }).order("publication_date", { ascending: false }))).map(announcement);
  const categories = [...new Set(all.map((item) => item.category))].sort();
  const years = [...new Set(all.map((item) => item.publicationDate?.slice(0, 4)).filter((value): value is string => Boolean(value)))].sort((a, b) => b.localeCompare(a));
  const filtered = all.filter((item) => (!filters.category || item.category === filters.category) && (!filters.year || item.publicationDate?.startsWith(filters.year)));
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.min(Math.max(1, filters.page ?? 1), pages);
  return { items: filtered.slice((page - 1) * 12, page * 12), total: filtered.length, page, pages, categories, years };
}

export async function getAnnouncement(slug: string): Promise<InvestorAnnouncement | null> {
  const supabase = client();
  if (!supabase) return null;
  const data = await rows(supabase, "v_public_announcements", (q) => q.eq("slug", slug).limit(1));
  return data[0] ? announcement(data[0]) : null;
}

export async function getReports(): Promise<{ reports: InvestorDocument[]; corporateDocuments: InvestorDocument[] }> {
  const supabase = client();
  if (!supabase) return { reports: [], corporateDocuments: [] };
  const [reports, corporateDocuments] = await Promise.all([
    rows(supabase, "v_public_report_presentations", (q) => q.order("published_at", { ascending: false })),
    rows(supabase, "v_public_corporate_documents", (q) => q.order("published_at", { ascending: false })),
  ]);
  return { reports: reports.map(documentRow), corporateDocuments: corporateDocuments.map(documentRow) };
}

export async function getInvestorPresentation(): Promise<InvestorDocument | null> {
  const supabase = client();
  if (!supabase) return null;
  const data = await rows(supabase, "v_public_report_presentations", (q) => q.eq("type", "investor_presentation").order("published_at", { ascending: false }).limit(1));
  return data[0] ? documentRow(data[0]) : null;
}

export async function getPublicDocument(id: string): Promise<InvestorDocument | null> {
  const supabase = client();
  if (!supabase) return null;
  const reports = await rows(supabase, "v_public_report_presentations", (q) => q.eq("id", id).limit(1));
  if (reports[0]) return documentRow(reports[0]);
  const corporate = await rows(supabase, "v_public_corporate_documents", (q) => q.eq("id", id).limit(1));
  return corporate[0] ? documentRow(corporate[0]) : null;
}

export async function getInvestorSitemapRows() {
  const supabase = client();
  const now = new Date().toISOString();
  const base = ["/investors", "/investors/announcements", "/investors/reports-presentations", "/investors/contact"].map((url) => ({ url, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 }));
  const groups = Object.keys(INVESTOR_GROUP_ROUTES).map((group) => ({ url: `/investors/${group}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 }));
  if (!supabase) return [...base, ...groups];
  const announcements = await rows(supabase, "v_public_announcements", (q) => q.select("slug,updated_at").order("publication_date", { ascending: false }));
  return [...base, ...groups, ...announcements.map((row) => ({ url: `/investors/announcements/${row.slug}`, lastModified: row.updated_at ?? now, changeFrequency: "monthly" as const, priority: 0.5 }))];
}

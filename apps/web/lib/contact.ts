/* eslint-disable @typescript-eslint/no-explicit-any */
import "server-only";

import { createClient } from "@supabase/supabase-js";

type Row = Record<string, any>;
type LooseClient = { from: (table: string) => any };

export const CONTACT_SECTION_ORDER = [
  "hero", "contact_options", "general_inquiry", "research_collaboration", "technology_platforms",
  "business_commercialization", "partnerships", "media_press", "careers", "locations", "faq", "final_cta",
] as const;

export type ContactSection = { id: string; type: string; position: number; data: Record<string, unknown>; status: string };
export type ContactField = { id: string; fieldKey: string; label: string; required: boolean; position: number };
export type ContactCategory = {
  id: string; slug: string; name: string; description: string | null; formVariant: string; redirectHref: string | null;
  priority: string; showAsCard: boolean; displayOrder: number; fields: ContactField[];
};
export type OfficeLocation = { id: string; name: string; address: string | null; email: string | null; phone: string | null; businessHours: string | null; mapUrl: string | null };
export type ContactFaq = { id: string; question: string; answer: string; categoryId: string | null };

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
  if (error) { console.error(`contact query ${table} failed`, error.message); return []; }
  return (data ?? []) as Row[];
}

function field(row: Row): ContactField { return { id: String(row.id), fieldKey: String(row.field_key), label: String(row.label), required: Boolean(row.required), position: Number(row.position ?? 0) }; }
function category(row: Row, fields: Row[]): ContactCategory {
  return { id: String(row.id), slug: String(row.slug), name: String(row.name), description: row.description ?? null, formVariant: String(row.form_variant), redirectHref: row.redirect_href ?? null, priority: String(row.priority), showAsCard: Boolean(row.show_as_card), displayOrder: Number(row.display_order ?? 0), fields: fields.filter((item) => item.category_id === row.id).sort((a, b) => Number(a.position) - Number(b.position)).map(field) };
}

export async function getContactPage(categorySlug?: string): Promise<{
  page: Row | null; sections: ContactSection[]; categories: ContactCategory[]; selected: ContactCategory | null;
  offices: OfficeLocation[]; faqs: ContactFaq[]; platforms: Array<{ id: string; slug: string; name: string }>; branches: Array<{ id: string; slug: string; name: string }>;
}> {
  const supabase = client();
  if (!supabase) return { page: null, sections: [], categories: [], selected: null, offices: [], faqs: [], platforms: [], branches: [] };
  const [pages, sections, categoryRows, fieldRows, offices, faqs, platforms, branches] = await Promise.all([
    rows(supabase, "pages", (q) => q.eq("slug", "contact").eq("status", "published").eq("is_visible", true).limit(1)),
    rows(supabase, "page_sections", (q) => q.order("position")),
    rows(supabase, "v_contact_categories", (q) => q.order("display_order")),
    rows(supabase, "contact_form_fields", (q) => q.order("position")),
    rows(supabase, "office_locations", (q) => q.eq("status", "published").order("display_order")),
    rows(supabase, "contact_faqs", (q) => q.eq("status", "published").order("display_order")),
    rows(supabase, "platforms", (q) => q.eq("status", "published").is("archived_at", null).order("display_order")),
    rows(supabase, "branches", (q) => q.eq("status", "published").is("archived_at", null).order("display_order")),
  ]);
  const page = pages[0] ?? null;
  const pageSections = page ? sections.filter((section) => section.page_id === page.id && section.status === "published" && !section.archived_at) : [];
  const categories = categoryRows.map((row) => category(row, fieldRows));
  return {
    page,
    sections: pageSections.map((section) => ({ id: String(section.id), type: String(section.type), position: Number(section.position), data: section.data ?? {}, status: String(section.status) })),
    categories,
    selected: categorySlug ? categories.find((item) => item.slug === categorySlug) ?? null : null,
    offices: offices.map((row) => ({ id: String(row.id), name: String(row.name), address: row.address ?? null, email: row.email ?? null, phone: row.phone ?? null, businessHours: row.business_hours ?? null, mapUrl: row.map_url ?? null })),
    faqs: faqs.map((row) => ({ id: String(row.id), question: String(row.question), answer: String(row.answer), categoryId: row.category_id ?? null })),
    platforms: platforms.map((row) => ({ id: String(row.id), slug: String(row.slug), name: String(row.name) })),
    branches: branches.map((row) => ({ id: String(row.id), slug: String(row.slug), name: String(row.name) })),
  };
}

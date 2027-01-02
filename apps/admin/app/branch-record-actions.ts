"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { revalidateWebAfterResponse } from "@/lib/web-service";

type LooseClient = {
  from: (table: string) => {
    insert: (payload: Record<string, unknown>) => { select: (columns: string) => { single: () => Promise<{ data: { id: string } | null; error: { message: string } | null }> } };
    update: (payload: Record<string, unknown>) => { eq: (column: string, value: string) => Promise<{ error: { message: string } | null }> };
    delete: () => { eq: (column: string, value: string) => Promise<{ error: { message: string } | null }> };
  };
};

const TABLES = new Set([
  "departments", "research_areas", "laboratories", "research_programs", "research_projects",
  "researchers", "publications", "scientific_resources", "research_technologies", "patents_ip",
  "partnerships", "research_teams", "shared_facilities", "iird_posts", "iird_positions",
  "technology_transfers", "lifecycle_nodes", "lifecycle_edges",
  "pharma_assets", "pharma_products", "pharma_partnerships", "pharma_regulatory_milestones",
  "pharma_lifecycle_stages", "pharma_development_handoffs",
  "safs_portfolio_categories", "safs_products", "safs_development_handoffs", "safs_lifecycle_stages",
  "iaist_product_lines", "iaist_products", "iaist_technology_handoffs", "iaist_lifecycle_stages",
]);

const AUDIT_TABLES = new Set([
  "departments", "research_areas", "laboratories", "research_programs", "research_projects",
  "researchers", "publications", "scientific_resources", "research_technologies", "patents_ip",
  "partnerships", "research_teams", "shared_facilities", "iird_posts", "iird_positions",
  "technology_transfers", "pharma_assets", "pharma_products", "pharma_partnerships",
  "pharma_regulatory_milestones", "pharma_development_handoffs", "safs_portfolio_categories",
  "safs_products", "safs_development_handoffs", "iaist_product_lines", "iaist_products",
  "iaist_technology_handoffs",
]);

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function done(path: string, message: string): never {
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

async function refresh(path: string) {
  revalidatePath(path);
  revalidatePath("/branches");
  revalidateWebAfterResponse(
    ["branches", "nav", "research", "home", "platforms"],
    ["/", "/branches", "/platforms", "/research/iird", "/pharmaceuticals", "/technology/smart-agriculture-food-safety", "/technology/ai-scientific-technologies"],
  );
}

function fieldValue(form: FormData, name: string): unknown {
  const kind = text(form, `kind_${name}`) || "text";
  const raw = form.get(`f_${name}`);
  if (kind === "checkbox") return raw === "on" || raw === "true";
  const value = typeof raw === "string" ? raw.trim() : "";
  if (kind === "number") {
    if (value === "") return null;
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (kind === "list") {
    return value === "" ? [] : value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
  }
  if (kind === "json") {
    if (value === "") return {};
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value === "" ? null : value;
}

function payloadFrom(form: FormData): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const key of form.keys()) {
    if (!key.startsWith("f_")) continue;
    const name = key.slice(2);
    if (!/^[a-z][a-z0-9_]*$/.test(name)) continue;
    payload[name] = fieldValue(form, name);
  }
  return payload;
}

export async function saveBranchRecord(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  const table = text(form, "table");
  const returnPath = text(form, "return_path");
  if (!TABLES.has(table) || !returnPath.startsWith("/")) fail("/branches", "Unknown branch record table");
  if (profile.role === "system_admin") fail(returnPath, "System Admin cannot edit branch records");

  const id = text(form, "id");
  const status = text(form, "status") || "draft";
  if (profile.role !== "super_admin" && status !== "draft" && status !== "in_review") {
    fail(returnPath, "Content Admin may save drafts or submit for review only");
  }

  const payload = payloadFrom(form);
  payload.status = status;
  if (
    profile.role === "super_admin"
    && (status === "approved" || status === "published")
    && ["pharma_development_handoffs", "safs_development_handoffs"].includes(table)
  ) {
    payload.approved_by = user.id;
    payload.approved_at = new Date().toISOString();
  }
  if (AUDIT_TABLES.has(table)) payload.updated_by = user.id;
  if (!id && AUDIT_TABLES.has(table)) payload.created_by = user.id;

  const client = supabase as unknown as LooseClient;
  const result = id
    ? await client.from(table).update(payload).eq("id", id)
    : await client.from(table).insert(payload).select("id").single();
  if (result.error) fail(returnPath, result.error.message);
  await refresh(returnPath);
  done(returnPath, id ? "Record saved" : "Record created");
}

export async function deleteBranchRecord(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may delete branch records");
  const table = text(form, "table");
  const id = text(form, "id");
  const returnPath = text(form, "return_path");
  if (!TABLES.has(table) || !returnPath.startsWith("/") || !id) fail("/branches", "Unknown branch record");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from(table).delete().eq("id", id);
  if (error) fail(returnPath, error.message);
  await refresh(returnPath);
  done(returnPath, "Record deleted");
}

export async function approveTechnologyTransfer(form: FormData) {
  const { supabase, user, profile } = await requireAdmin();
  if (profile.role !== "super_admin") fail("/branches", "Only a Super Admin may approve a transfer");
  const id = text(form, "id");
  const returnPath = text(form, "return_path");
  if (!id || !returnPath.startsWith("/")) fail("/branches", "Unknown transfer");
  const client = supabase as unknown as LooseClient;
  const { error } = await client.from("technology_transfers").update({
    state: "approved",
    approved_by: user.id,
    approved_at: new Date().toISOString(),
    updated_by: user.id,
  }).eq("id", id);
  if (error) fail(returnPath, error.message);
  await refresh(returnPath);
  done(returnPath, "Transfer approved");
}

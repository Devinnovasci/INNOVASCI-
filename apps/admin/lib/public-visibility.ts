import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Read the row the way an anonymous visitor would, so the admin can tell the
 * difference between "saved" and "actually on the public page". A row can be
 * published and still be invisible because of its audience, visibility flag,
 * publish window, archive state or its parent page.
 */
export type PublicVisibility = { visible: true } | { visible: false; reason: string };

type Row = Record<string, unknown>;
type ReadResult = { data: Row | null; error: { message: string } | null };
type Reader = {
  from: (table: string) => {
    select: (columns?: string) => {
      eq: (column: string, value: string) => { maybeSingle: () => Promise<ReadResult> };
    };
  };
};

function anonClient(): Reader | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) as unknown as Reader;
}

function time(value: unknown): number | null {
  if (typeof value !== "string" || !value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function describe(row: Row): string | null {
  const now = Date.now();
  if (row.status !== "published") return `its status is "${String(row.status)}"`;
  if (row.is_visible === false) return "it is not marked visible";
  if (row.audience && row.audience !== "public") return `its audience is "${String(row.audience)}"`;
  if (row.archived_at) return "it is archived";
  const publishAt = time(row.publish_at);
  if (publishAt !== null && publishAt > now) return `its publish window starts ${new Date(publishAt).toISOString()}`;
  const unpublishAt = time(row.unpublish_at);
  if (unpublishAt !== null && unpublishAt <= now) return `its publish window ended ${new Date(unpublishAt).toISOString()}`;
  return null;
}

/** `table` must be a table with a public read policy keyed on the owning page. */
export async function checkPubliclyVisible(
  table: string,
  id: string,
  reader: Reader,
): Promise<PublicVisibility> {
  const anon = anonClient();
  if (!anon) return { visible: false, reason: "the public Supabase key is not configured on the admin service" };

  const publicRead = await anon.from(table).select("id").eq("id", id).maybeSingle();
  if (publicRead.error) {
    console.error(`[public-visibility] ${table} anon read failed: ${publicRead.error.message}`);
    return { visible: false, reason: `the public read failed: ${publicRead.error.message}` };
  }
  if (publicRead.data) return { visible: true };

  const ownerRead = await reader.from(table).select("*").eq("id", id).maybeSingle();
  const row = (ownerRead.data ?? null) as Row | null;
  if (!row) return { visible: false, reason: "the record could not be read back" };

  const reason = describe(row);
  if (reason) return { visible: false, reason };

  if (table === "about_sections" && row.page_id) {
    const page = await anon.from("pages").select("id").eq("id", String(row.page_id)).maybeSingle();
    if (!page.error && !page.data) return { visible: false, reason: "its About page is not published" };
  }

  return { visible: false, reason: "the public read policy does not expose it" };
}

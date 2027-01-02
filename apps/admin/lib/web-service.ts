import "server-only";

import { after } from "next/server";

/**
 * The public web app is a separate service. In a Vercel deployment the `web`
 * service binding injects its internal base URL as `WEB_URL`; on other hosts the
 * public origin comes from `PUBLIC_SITE_URL` or the admin app's
 * `NEXT_PUBLIC_SITE_URL`. The admin app's own origin is never a valid target.
 */
export function webServiceBase(): string {
  const base =
    process.env.WEB_URL ??
    process.env.PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";
  return base.replace(/\/$/, "");
}

export type RevalidationResult =
  | { ok: true; tags: string[]; paths: string[] }
  | { ok: false; reason: "not_configured" | "rejected" | "unreachable"; detail: string };

/**
 * Ask the public app to drop the given cache tags and route entries.
 *
 * The result is returned rather than swallowed: a publish the public site never
 * hears about leaves stale content behind, so the caller must be able to report
 * that instead of claiming success.
 */
export async function revalidateWeb(tags: string[], paths: string[]): Promise<RevalidationResult> {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    const detail =
      "REVALIDATE_SECRET is not set on the admin service, so the public site cache cannot be invalidated.";
    console.error(`[revalidate-web] ${detail}`);
    return { ok: false, reason: "not_configured", detail };
  }

  const endpoint = `${webServiceBase()}/api/revalidate`;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags, paths }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const detail = `Public revalidation at ${endpoint} returned ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
      console.error(`[revalidate-web] ${detail}`);
      return { ok: false, reason: "rejected", detail };
    }

    const payload = (await response.json().catch(() => ({}))) as { tags?: unknown; paths?: unknown };
    return {
      ok: true,
      tags: Array.isArray(payload.tags) ? (payload.tags as string[]) : tags,
      paths: Array.isArray(payload.paths) ? (payload.paths as string[]) : paths,
    };
  } catch (error) {
    const detail = `Public revalidation at ${endpoint} failed: ${error instanceof Error ? error.message : String(error)}`;
    console.error(`[revalidate-web] ${detail}`);
    return { ok: false, reason: "unreachable", detail };
  }
}

/**
 * Clear the public cache once the admin response has been sent.
 *
 * Every save button used to wait for this cross-service call before redirecting,
 * which is what made the CMS feel slow. The write is already committed when the
 * redirect happens, so the invalidation can run in the request's background
 * scope instead of in front of the user. Callers that must report the result
 * (for example About, which warns when the public cache did not refresh) keep
 * awaiting `revalidateWeb` directly.
 */
export function revalidateWebAfterResponse(tags: string[], paths: string[]): void {
  after(async () => {
    await revalidateWeb(tags, paths);
  });
}

import "server-only";

/**
 * The public web app is a separate Vercel service. In a deployment the `web`
 * binding injects its internal base URL as `WEB_URL`; local development falls
 * back to the public site origin.
 */
export function webServiceBase(): string {
  const base = process.env.WEB_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return base.replace(/\/$/, "");
}

export async function revalidateWeb(tags: string[], paths: string[]): Promise<void> {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  try {
    const response = await fetch(`${webServiceBase()}/api/revalidate`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags, paths }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error(`Web revalidation failed with status ${response.status}`);
  } catch {
    // Local revalidatePath calls still clear the admin render cache.
  }
}

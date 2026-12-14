import "server-only";

/** Base URL for links that send a browser to the public web app. */
export function publicSiteBase(): string {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (vercelHost ? `https://${vercelHost}` : undefined) ??
    "http://localhost:3000";
  return base.replace(/\/$/, "");
}

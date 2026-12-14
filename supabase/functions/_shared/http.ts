export const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-iscf-signature",
  "content-type": "application/json",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

export function methodNotAllowed(): Response {
  return json({ error: "Method not allowed" }, 405);
}

function jsonDefault(name: string): string | undefined {
  const raw = Deno.env.get(name);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as { default?: unknown };
    return typeof parsed.default === "string" ? parsed.default : undefined;
  } catch {
    return undefined;
  }
}

const KEY_ALIASES: Record<string, string> = {
  SUPABASE_ANON_KEY: "SUPABASE_PUBLISHABLE_KEYS",
  SUPABASE_SERVICE_ROLE_KEY: "SUPABASE_SECRET_KEYS",
};

export function requiredEnv(name: string): string {
  const alias = KEY_ALIASES[name];
  const value = (alias ? jsonDefault(alias) : undefined) ?? Deno.env.get(name);
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

/** Publishable key, falling back to the legacy anon key. */
export function publishableKey(): string | undefined {
  return jsonDefault("SUPABASE_PUBLISHABLE_KEYS") ?? Deno.env.get("SUPABASE_ANON_KEY");
}

/** Secret key, falling back to the legacy service role key. */
export function secretKey(): string | undefined {
  return jsonDefault("SUPABASE_SECRET_KEYS") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("cf-connecting-ip") ?? "unknown";
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hmacSha256(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

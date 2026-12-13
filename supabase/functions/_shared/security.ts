const PRIVATE_V4 = [
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
];

export function safeHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "metadata.google.internal") return false;
    if (host.includes(":") && (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd"))) return false;
    if (PRIVATE_V4.some((pattern) => pattern.test(host))) return false;
    return true;
  } catch {
    return false;
  }
}

export type ScanResult = { clean: boolean; reason: string };

// Fail closed: without a configured scanner a file is never treated as clean.
export async function scanArtifact(path: string): Promise<ScanResult> {
  const scanner = Deno.env.get("SCAN_ENGINE_URL");
  if (!scanner) return { clean: false, reason: "No malware scanner is configured" };
  const response = await fetch(`${scanner.replace(/\/$/, "")}/scan`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${Deno.env.get("SCAN_ENGINE_TOKEN") ?? ""}` },
    body: JSON.stringify({ path }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) return { clean: false, reason: `Scanner failed with ${response.status}` };
  const body = (await response.json()) as { clean?: unknown; reason?: unknown };
  return { clean: body.clean === true, reason: typeof body.reason === "string" ? body.reason : "" };
}

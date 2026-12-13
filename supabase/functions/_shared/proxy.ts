export async function proxy(request: Request, path: string): Promise<Response> {
  const target = Deno.env.get("PUBLIC_APP_URL");
  if (!target) return Response.json({ error: "PUBLIC_APP_URL is not configured" }, { status: 503 });
  const headers = new Headers();
  for (const key of ["content-type", "authorization", "x-forwarded-for", "x-real-ip"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const response = await fetch(`${target.replace(/\/$/, "")}${path}`, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
  });
  const output = new Headers(response.headers);
  output.set("cache-control", "no-store");
  return new Response(response.body, { status: response.status, headers: output });
}

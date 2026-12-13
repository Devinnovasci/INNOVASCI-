import { proxy } from "../_shared/proxy.ts";

Deno.serve((request) => {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Not found" }, { status: 404 });
  return proxy(request, `/api/investors/data-room/download/${id}`);
});

import { proxy } from "../_shared/proxy.ts";

Deno.serve((request) => proxy(request, "/api/investors/subscribe/confirm"));

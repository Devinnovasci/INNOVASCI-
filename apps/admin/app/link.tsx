import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Every CPMS route is dynamic and behind `requireAdmin`, so a prefetch only
 * fetches a loading shell and still pays a session lookup per link. A dashboard
 * with dozens of row links turned that into a burst of auth round trips on every
 * page view, so admin links prefetch on intent instead.
 */
export function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
